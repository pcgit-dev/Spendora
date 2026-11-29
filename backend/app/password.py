
from getpass import getpass

from app.database import SessionLocal
from app.models import User
from app.auth import hash_password


def reset_password():

    user_id = input("Enter employee ID: ").strip()

    with SessionLocal.begin() as db:

        user = db.get(User, user_id)

        if user is None:
            print("User not found.")
            return

        password = getpass("Enter new password: ")
        confirm = getpass("Confirm new password: ")

        if len(password) < 12:
            print("Password must be at least 12 characters.")
            return

        if password != confirm:
            print("Passwords do not match.")
            return

        user.password_hash = hash_password(password)

        email = user.email

    print(f"Password successfully reset for {email}")


if __name__ == "__main__":
    reset_password()
