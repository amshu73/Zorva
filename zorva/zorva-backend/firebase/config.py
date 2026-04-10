from services.notifications import init_firebase


def get_firebase_app():
    return init_firebase()
