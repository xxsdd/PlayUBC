# 和朋友一起做 PlayUBC

接受 GitHub 邀请后，打开电脑上的 Codex 或 Claude Code，复制这段话，把最后一句换成你的想法。也可以直接说中文，附上你拍的照片。

> 这是我参与制作的游戏 https://github.com/xxsdd/PlayUBC 。先阅读 docs/friends.md 和 AI_HANDOFF.md，帮我准备好本地环境。请先让我试玩，看完我可能还要改。等我明确说“上线”后，用我自己的 GitHub 账号按受邀发布流程操作，帮我跟到正式站验证完成。我的想法是在 Music Building 做一个可以走进去的排练室。

第一次使用时，AI 可能会让你在浏览器里登录自己的 GitHub。不要把密码、验证码或令牌粘贴到聊天里。改动和素材提交后会公开，请只用可以分享的内容。

**试玩时**直接说哪里需要改，比如“门太窄了，把钢琴往左挪一点”。想发到正式网站时说“我试玩过了，这一版可以上线”。只是想让别人先看看，可以说“只给我看试玩版，先别上线”。

## Instructions for the coding assistant

1. Use the contributor’s own GitHub CLI login. Help them install Git, Node 24 and the GitHub CLI if missing. Check `gh auth status` and `gh api repos/xxsdd/PlayUBC --jq .permissions.push`. For login use the interactive browser flow. Keep secrets out of chat. No Cloudflare login, Studio token or owner credentials are needed.
2. Start in a fresh checkout of current main. Preserve any previous drafts. Read [AI_HANDOFF.md](../AI_HANDOFF.md), [API.md](../API.md) and [CONTRIBUTING.md](../CONTRIBUTING.md). Run `npm ci --prefix work --ignore-scripts`. For this invited path use the upstream checkout and keep HEAD on the original main commit. Keep reference photos and personal files outside the repository.
3. For one walkable room follow [the scene guide](scenes.md). For gameplay, work on the browser modules in `work/*.js`. Test with `npm test` and `node work/build.cjs`. Open `outputs/UBC Simulator/index.html` locally. Show the player a link and what to try. Iterate locally. Verify the actual preview before asking for a decision.
4. **Wait for the creator to say publish.** Show which files will become public. If the creator wants review only or lacks write access, use an ordinary topic branch and PR. Never request an admin override. For a public room proposal use the scene command with `--review`.
5. When authorized, choose one command below. Run from the repo root. The tool pushes a separate branch and prints a PR link. It leaves the local checkout intact. GitHub checks the change and the invited identity. The tool merges only the approved revision with the contributor's GitHub login. It waits for the production job. Leave the terminal running.
   - **One room** · Run `npm run scene -- submit music-lobby --confirm` with the previewed room id. The tool selects only its model and manifest.
   - **Game logic** · Stage just the requested files by name, e.g. `git add -- work/game.js`. Check `git diff --cached`. Run `npm run ship -- --confirm`. The command creates a commit from the index. Do not commit separately.
   - **Previously previewed expansion** · In a clean clone of current main, run `npm run ship -- --overlay <baseline> <previewed-revision> --confirm`. Use the last integrated commit as the baseline and the tested expansion commit as the second revision. Only added and modified game modules are included. Deleted files stay on main. If main has newer changes to a selected file, reconcile and preview again.
6. Verify that the production job succeeded and the change is visible on [playubc.com](https://playubc.com/). For a room, use the printed doorway link, walk inside and return outside. Report the PR link, playable URL, what was verified and anything outstanding. For another change start with fresh main. Keep drafts until the creator confirms the result.

If a release is interrupted, use the printed resume command for the exact PR and SHA. If main or the model changed, reconcile the files, preview again and get fresh confirmation. For a failed check, inspect the failing job. Never call a failed or pending release live.

## What still needs a maintainer

Public fork submissions, mixed changes, file removals, generated entries, build tools, dependencies, the HTML shell, server code and repository settings take the ordinary review path. Small decorative items still have a [separate public route](creator.md).

## Owner controls

Invite only people you trust to publish browser code for all players. Use [Collaborators](https://github.com/xxsdd/PlayUBC/settings/access) to invite or remove a writer. Close their outstanding release PRs when revoking access. To pause automatic approvals disable the **Invited publishing** workflow. Keep the required verify check, stale review dismissal, code owner review and protected main deployment environment. GitHub Actions must be allowed to approve PRs. Keep the release key only in the main-only environment. To undo a release, restore a prior version in [Studio](studio.md) and revert the matching Git change before publishing further edits.
