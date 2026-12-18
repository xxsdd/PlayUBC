# PlayUBC Studio

## If you have an invitation

1. Open the private link from the owner. No account is needed. The link disappears from the address bar after loading. Keep your original link private and reopen it to sign in again.
2. Pick a browser module such as `game.js` or `simulation.js`. Edit it directly or import individual .js, .mjs or .cjs files from a local copy. A new module needs an import from the game. **Export draft** downloads the current module map as JSON for backup.
3. Choose **Build preview** and then **Play & share**. The separate trial site runs a solo game without live services. Only share that trial URL. Check both desktop and mobile before publishing. Unpublished trials become eligible for cleanup after seven days.
4. Choose **Publish to playubc.com** and confirm. Players see the new version on the next page load. If someone published in the meantime, save your work, reopen the invitation and reconcile the changes.

**Anyone with an invitation can publish arbitrary browser code to all players.** An editor can break gameplay or change what visitors see. Keep invites out of public posts, screenshots, commits and AI prompts. No repository, infrastructure, mail, billing or owner credentials are included. Changes in Studio are stored separately from Git. Mirror important work back into a pull request for long-term maintenance.

## For the owner

Use the private owner link to create a separate invitation per contributor in **Manage invitations**. The label appears in the release log. Use a nickname. Revoking a link stops future writes from it. To undo a release, open **Release history** and restore a prior version or the packaged game. Restoration creates another revision. Revoke compromised invitations before restoring. If a release breaks the game, the independent Studio site still works.

## GitHub workflow

Pull requests run the normal checks without publisher credentials. A trusted workflow reads three bounded data files from the artifact and posts a trial link to the matching open PR. It never checks out the incoming branch. GitHub may require approval to run an external contributor's first workflow.

On a verified push to main, the production job publishes changed browser modules with the same version guard as Studio. A conflicting edit stops the release. Framework, HTML shell, raw geometry, textures, dependencies and service changes still need a maintainer to rebuild and deploy the infrastructure. The trial renderer uses the site's packaged data, so review data changes locally.

For self-hosting use independent origins and keys. Build from work/ with `node cloudflare/build.cjs`. Deploy Studio with its own SQLite Durable Object, then trials and production Pages with a RELEASES binding. Set OWNER_HASH and CI_HASH to SHA-256 digests of two different random 32-byte secrets encoded as lowercase hex (hash the hex text). Store only the CI secret in the main-restricted GitHub environment under STUDIO_RELEASE_KEY. Keep the owner secret off GitHub. Replace the hosts in the editor and deployment scripts. Never use the original project's publish destinations for a fork.
