// 檢查網站，再推送 source 分支。GitHub Actions 的 Publish 會建置並發布到 main。
import { execFileSync, execSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const run = (command) => execSync(command, { stdio: "inherit" });
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (git("branch", "--show-current") !== "source") fail("請先切換到 source 分支。");
if (git("status", "--porcelain")) fail("還有沒 commit 的修改，請先 commit 再部署。");

run("npm run check");
run("npm run build");
run("git push origin source");
console.log("已推送，幾分鐘後網站會更新。進度在 GitHub 的 Actions 分頁。");
