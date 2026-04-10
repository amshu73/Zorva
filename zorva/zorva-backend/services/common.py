from datetime import date, datetime
from uuid import UUID

from fastapi import HTTPException, status

from schemas import APIResponse


def success_response(data=None, message: str = "OK") -> APIResponse:
    return APIResponse(success=True, data=data or {}, message=message)


def error_response(message: str, data=None, code: int = status.HTTP_400_BAD_REQUEST) -> HTTPException:
    return HTTPException(status_code=code, detail={"success": False, "data": data or {}, "message": message})


def indian_currency(value: float) -> str:
    sign = "-" if value < 0 else ""
    value = abs(value)
    integer_part, _, fraction_part = f"{value:.2f}".partition(".")
    if len(integer_part) > 3:
        last_three = integer_part[-3:]
        rest = integer_part[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        integer_part = ",".join(parts + [last_three])
    return f"{sign}₹{integer_part}" if fraction_part == "00" else f"{sign}₹{integer_part}.{fraction_part}"


def serialize_datetime(value: datetime | date | None) -> str | None:
    return value.isoformat() if value else None


def uuid_list_to_str(values: list[UUID]) -> list[str]:
    return [str(value) for value in values]
