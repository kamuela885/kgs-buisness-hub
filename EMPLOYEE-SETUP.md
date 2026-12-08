# Employee portal activation
1. Back up the owner workspace. In Firebase Authentication > Users, copy the existing owner's UID.
2. In Firestore Data, create collection kgsAdmin and document with that exact owner UID as document ID. Add boolean field active = true (the rules check existence, not this field). Never create this document for an employee.
3. Review the current deployed rules against firestore.rules in this repository. Publish the revised rules in Firebase Console only after confirming they preserve any other required rules. Test with the emulator or rules simulator before real use.
4. In Authentication > Users, add a distinct email/password account for each employee. Copy their UID. In the owner app > Employees, register that UID and name. Do not reuse the owner account.
5. Employee portal: https://kamuela885.github.io/kgs-buisness-hub/employee/
6. Use Safari Share > Add to Home Screen on iPhone, or Chrome menu > Add to Home screen on Android.
Test with a disposable employee account: sign in, clock in, refresh, clock out, check owner totals, reject anonymous writes, reject access to other employees' shifts and owner records, reject forged timestamps and duplicate shift creation, disable employee access after clock-out. Current rules and frontend code have not been tested against the live database. Employee clock requires internet, has no GPS recording, break deductions or shift correction workflow. Do not use as sole payroll record until validated.
