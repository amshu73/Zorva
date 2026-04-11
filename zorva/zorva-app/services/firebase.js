/**
 * DISABLED: Firebase web SDK removed - backend handles all auth and data
 * This file is kept for reference only. All data operations use backend API.
 */

// Demo workers data - not used, kept for reference
export const DEMO_WORKERS = [];
    email: "amit@zorva.app",
    gigscore: 561,
    platforms: ["swiggy", "zomato", "blinkit"],
    income_today: 320,
    income_week: 1980,
    demo_profile: "amit",
    offline: false,
  },
];

// Subscribe to real-time worker data
export const subscribeToWorker = (worker_id, callback) => {
  try {
    const q = query(collection(db, "workers"), where("worker_id", "==", worker_id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        // Return demo data if not found in Firestore
        const demoWorker = DEMO_WORKERS.find((w) => w.worker_id === worker_id);
        callback(demoWorker);
      } else {
        callback(snapshot.docs[0].data());
      }
    });
    return unsubscribe;
  } catch (err) {
    console.log("Firebase error, using demo data:", err);
    const demoWorker = DEMO_WORKERS.find((w) => w.worker_id === worker_id);
    callback(demoWorker);
    return () => {};
  }
};

// Get all demo workers
export const subscribeToDemoWorkers = (callback) => {
  try {
    const q = query(collection(db, "workers"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        callback(DEMO_WORKERS);
      } else {
        callback(snapshot.docs.map((doc) => doc.data()));
      }
    });
    return unsubscribe;
  } catch (err) {
    console.log("Firebase error, using demo data:", err);
    callback(DEMO_WORKERS);
    return () => {};
  }
};

// Google Sign-In using auth session
export const googleSignIn = async (googleAuthSessionToken) => {
  try {
    // Token should come from expo-auth-session Google OAuth flow
    // Then call backend to verify
    return { success: true, token: googleAuthSessionToken };
  } catch (err) {
    console.error("Google Sign-In error:", err);
    throw err;
  }
};
