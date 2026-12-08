# KGS Business Hub — deployment
The static GitHub Pages frontend is independent of the Firebase backend.
Do not commit API keys, service-account credentials or private records.
For optional AI and file uploads, enable Firebase billing (Blaze), initialize Cloud Storage, and use an authenticated Firebase CLI environment:
1. npm install -g firebase-tools
2. firebase login
3. firebase use kgs-business-hub
4. cd functions && npm install && cd ..
5. firebase functions:secrets:set OPENAI_API_KEY
6. firebase functions:secrets:set KGS_OWNER_UID (copy the owner UID from Firebase Authentication; never use a password)
7. firebase deploy --only functions,storage
AI is owner-only, read-only, limited to 30 requests/day UTC and selected context. OpenAI API billing is separate. Test AI and uploads with non-sensitive data first.
Before entering confidential data, use the Firebase rules simulator/emulator to verify anonymous and cross-user access is denied. Do not overwrite the live Firestore rules without reviewing them. Back up data before upgrades.