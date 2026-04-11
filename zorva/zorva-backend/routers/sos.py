from datetime import datetime, timedelta
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from database.spatial import haversine_distance_km
from models import SOSEvent, Worker, WorkerLocation
from schemas import SOSCancelRequest, SOSRespondRequest, SOSTriggerRequest
from services.common import error_response, success_response
from services.dependencies import get_current_worker
from services.notifications import send_push_notification, write_realtime


router = APIRouter(tags=["sos"])

POLICE_STATIONS = [
    {"name": "Koramangala PS", "phone": "+91-80-22943735"},
    {"name": "Indiranagar PS", "phone": "+91-80-25250033"},
    {"name": "HSR Layout PS", "phone": "+91-80-22943450"},
]


@router.post("/trigger")
async def trigger(
    payload: SOSTriggerRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    # Save SOS event
    sos = SOSEvent(worker_id=current_worker.id, latitude=payload.latitude, longitude=payload.longitude, status="active")
    db.add(sos)
    await db.commit()
    
    # Update current worker's location
    loc_result = await db.execute(select(WorkerLocation).where(WorkerLocation.worker_id == current_worker.id))
    worker_loc = loc_result.scalar_one_or_none()
    if worker_loc:
        worker_loc.latitude = payload.latitude
        worker_loc.longitude = payload.longitude
        worker_loc.is_online = True
        worker_loc.updated_at = datetime.utcnow()
    else:
        worker_loc = WorkerLocation(
            worker_id=current_worker.id,
            latitude=payload.latitude,
            longitude=payload.longitude,
            is_online=True
        )
        db.add(worker_loc)
    
    await db.refresh(sos)

    # Find nearby online workers
    locations_result = await db.execute(select(WorkerLocation, Worker).join(Worker, Worker.id == WorkerLocation.worker_id))
    nearby = []
    responder_ids = []
    for location, worker in locations_result.all():
        if worker.id == current_worker.id or not location.is_online:
            continue
        distance = haversine_distance_km(payload.latitude, payload.longitude, location.latitude, location.longitude)
        if distance <= 2.0:
            nearby.append({
                "name": worker.name,
                "worker_id": str(worker.id),
                "distance_km": round(distance, 2),
                "status": "notified",
                "latitude": location.latitude,
                "longitude": location.longitude,
                "phone": worker.phone,
            })
            responder_ids.append(worker.id)
            send_push_notification(
                worker.fcm_token,
                "Zorva SOS nearby",
                f"{current_worker.name} needs help {round(distance, 2)}km away.",
                {
                    "sos_id": str(sos.id),
                    "worker_name": current_worker.name,
                    "latitude": payload.latitude,
                    "longitude": payload.longitude,
                },
            )
    sos.responder_ids = responder_ids
    await db.commit()
    
    # Write real-time event for all responders to receive
    write_realtime(
        f"/sos_events/{sos.id}",
        {
            "worker_id": str(current_worker.id),
            "worker_name": current_worker.name,
            "latitude": payload.latitude,
            "longitude": payload.longitude,
            "status": "active",
            "responders": [str(item) for item in responder_ids],
            "nearby_count": len(nearby),
            "created_at": sos.created_at.isoformat(),
        },
    )
    return success_response(
        {
            "sos_id": str(sos.id),
            "your_location": {
                "latitude": payload.latitude,
                "longitude": payload.longitude,
                "name": current_worker.name,
            },
            "nearby_workers": nearby,
            "alerted_count": len(nearby),
            "police_alerted": True,
            "police_stations": POLICE_STATIONS,
            "estimated_response_minutes": 4,
        },
        "SOS triggered successfully",
    )


@router.post("/respond")
async def respond(
    payload: SOSRespondRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(SOSEvent).where(SOSEvent.id == payload.sos_id))
    sos = result.scalar_one_or_none()
    if not sos:
        raise error_response("SOS event not found", code=404)
    reward = None
    if payload.action == "arrived":
        reward = {"badge": "Hero Badge", "credit": 500}
    if current_worker.id not in sos.responder_ids:
        sos.responder_ids = sos.responder_ids + [current_worker.id]
    await db.commit()
    write_realtime(
        f"/sos_events/{sos.id}/responses/{current_worker.id}",
        {"action": payload.action, "worker_name": current_worker.name, "updated_at": datetime.utcnow().isoformat()},
    )
    return success_response({"sos_id": str(sos.id), "action": payload.action, "reward": reward}, "SOS response recorded")


@router.post("/cancel")
async def cancel(
    payload: SOSCancelRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(SOSEvent).where(SOSEvent.id == payload.sos_id, SOSEvent.worker_id == current_worker.id))
    sos = result.scalar_one_or_none()
    if not sos:
        raise error_response("Active SOS not found", code=404)
    sos.status = "resolved"
    sos.resolved_at = datetime.utcnow()
    await db.commit()
    write_realtime(f"/sos_events/{sos.id}", {"status": "resolved", "resolved_at": sos.resolved_at.isoformat()})
    return success_response({"sos_id": str(sos.id), "status": sos.status}, "SOS cancelled")


@router.get("/active")
async def active(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SOSEvent)
        .where(SOSEvent.worker_id == current_worker.id, SOSEvent.status == "active")
        .order_by(SOSEvent.created_at.desc())
        .limit(1)
    )
    sos = result.scalar_one_or_none()
    return success_response(
        {
            "active": bool(sos),
            "event": {
                "sos_id": str(sos.id),
                "latitude": sos.latitude,
                "longitude": sos.longitude,
                "created_at": sos.created_at.isoformat(),
            }
            if sos
            else None,
        },
        "Active SOS fetched",
    )


@router.post("/test-notify")
async def test_notify(current_worker: Worker = Depends(get_current_worker)):
    """Send a test SOS notification to the calling worker's own device. Use this to verify push notifications work end-to-end."""
    if not current_worker.fcm_token:
        return error_response("No push token registered for this worker. Open the app and log in again to register.", code=400)
    result = send_push_notification(
        current_worker.fcm_token,
        "🆘 SOS Alert",
        f"{current_worker.name} needs help nearby! (This is a test notification)",
        {"sos_id": "test-123", "worker_name": current_worker.name},
    )
    return success_response({"token_prefix": current_worker.fcm_token[:30] + "...", "result": result}, "Test notification sent")


@router.get("/nearby-active")
async def nearby_active(
    latitude: float = Query(...),
    longitude: float = Query(...),
    radius_km: float = Query(default=2.0),
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    """Poll for active SOS events within radius_km of the given coordinates.
    Returns events created in the last 10 minutes that are still active and not triggered by the calling worker."""
    cutoff = datetime.utcnow() - timedelta(minutes=10)
    result = await db.execute(
        select(SOSEvent, Worker)
        .join(Worker, Worker.id == SOSEvent.worker_id)
        .where(SOSEvent.status == "active", SOSEvent.created_at >= cutoff)
    )
    nearby = []
    for sos, worker in result.all():
        if worker.id == current_worker.id:
            continue
        distance = haversine_distance_km(latitude, longitude, sos.latitude, sos.longitude)
        if distance <= radius_km:
            nearby.append({
                "sos_id": str(sos.id),
                "worker_name": worker.name,
                "distance_km": round(distance, 2),
                "latitude": sos.latitude,
                "longitude": sos.longitude,
                "created_at": sos.created_at.isoformat(),
            })
    return success_response({"alerts": nearby, "count": len(nearby)}, "Nearby SOS events fetched")
