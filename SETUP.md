# KGS Business Hub — deployment
The static GitHub Pages frontend is independent of Firebase. Do not commit private records or service-account credentials.
For optional private file uploads, initialize Cloud Storage and use an authenticated Firebase CLI environment to deploy storage rules: `firebase deploy --only storage`. Storage may require billing activation.
Before entering confidential data, verify anonymous and cross-user access is denied using the Firebase rules simulator or emulator. Back up data before upgrades.
