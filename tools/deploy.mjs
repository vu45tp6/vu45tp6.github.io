// 建置網站，推送 source 分支，再把 dist/ 的內容放到 main 分支。GitHub Pages 會發布 main。
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const git = (args, cwd) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const run = (command) => execFileSync(command, { shell: true, stdio: "inherit" });
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (git(["branch", "--show-current"]) !== "source") fail("請先切換到 source 分支。");
if (git(["status", "--porcelain"])) fail("還有沒 commit 的修改，請先 commit 再部署。");

rmSync("dist", { recursive: true, force: true });
run("npm run check");
run("npm run build");
if (!existsSync("dist/index.html") || !existsSync("dist/.nojekyll")) fail("建置結果不完整。");

git(["push", "origin", "source"]);
git(["fetch", "origin", "main"]);

const sha = git(["rev-parse", "HEAD"]);
const worktree = join(mkdtempSync(join(tmpdir(), "blog-deploy-")), "main");
git(["worktree", "add", "--detach", worktree, "origin/main"]);
try {
  // .github 放的是 Dependabot 設定，GitHub 只讀預設分支上的那一份。
  for (const name of readdirSync(worktree)) {
    if (name !== ".git" && name !== ".github") {
      rmSync(join(worktree, name), { recursive: true, force: true });
    }
  }
  cpSync("dist", worktree, { recursive: true });
  git(["add", "--all"], worktree);
  if (git(["status", "--porcelain"], worktree)) {
    git(["commit", "-m", `Publish source ${sha}`, ...process.argv.slice(2)], worktree);
    git(["push", "origin", "HEAD:main"], worktree);
    console.log("已推送到 main，GitHub Pages 幾分鐘內會更新。");
  } else {
    console.log("網站內容沒有變動，不需要部署。");
  }
} finally {
  git(["worktree", "remove", "--force", worktree]);
}
