# Windows publisher signing plan

The 0.33.32 test workflow does not sign or publish installers. Its SHA-512
check verifies the downloaded 0.33.31 installer against a previously checked
digest. This does not establish publisher identity.

Before enabling signing, obtain explicit owner approval for the publisher
identity, cost and signing provider. Use an organization-validated Windows
code signing service with a protected non-exportable key and timestamping.
Keep access restricted to approved release jobs on protected refs. Never
place private keys, certificates with key material or secrets in the source
tree, test branches, test logs or artifacts.

On a staging build, verify the application and NSIS installer independently
using Get-AuthenticodeSignature and signtool verify /pa /all /v. Check the
expected subject, trusted chain and timestamp. Confirm electron-updater's
publisher validation for both upgrades and certificate renewal. Test the
transition from the unsigned release in a disposable Windows VM. Avoid
trust-store exceptions. Stop production publishing if any check fails.
