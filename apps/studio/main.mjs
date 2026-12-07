import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readProject, saveProject } from "../../packages/runtime/files.mjs";
import {
  compileEntries,
  componentEntries,
} from "../../packages/runtime/extensions.mjs";
const icon = fileURLToPath(
  new URL("../../packages/brand/weave/weave-studio-icon.png", import.meta.url),
);
let file;
app.whenReady().then(async () => {
  app.dock?.setIcon(icon);
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon,
    webPreferences: {
      preload: fileURLToPath(new URL("./preload.cjs", import.meta.url)),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.on("will-prevent-unload", (event) => {
    const response = dialog.showMessageBoxSync(win, {
      type: "warning",
      message: "Discard unsaved changes?",
      detail: "This project has unsaved changes.",
      buttons: ["Cancel", "Discard changes"],
      defaultId: 0,
      cancelId: 0,
    });
    if (response === 1) event.preventDefault();
  });
  win.webContents.on("before-input-event", (event, input) => {
    if (
      input.type === "keyDown" &&
      input.key.toLowerCase() === "q" &&
      input.control &&
      !input.alt &&
      !input.shift &&
      !input.meta
    ) {
      event.preventDefault();
      if (!input.isAutoRepeat) win.close();
    }
  });
  ipcMain.handle("project:open", async (event) => {
    if (event.senderFrame !== win.webContents.mainFrame)
      throw Error("Unknown window");
    const result = await dialog.showOpenDialog(win, {
      properties: ["openDirectory"],
    });
    if (result.canceled) return null;
    const next = join(result.filePaths[0], "weave.json");
    const project = await readProject(next);
    file = next;
    return project;
  });
  ipcMain.handle("project:approve", async (event) => {
    if (event.senderFrame !== win.webContents.mainFrame || !file)
      throw Error("Open a project.");
    const selected = file;
    const project = await readProject(selected);
    const { response } = await dialog.showMessageBox(win, {
      type: "question",
      message: "Allow this project's code?",
      detail: selected,
      buttons: ["Cancel", "Allow"],
      defaultId: 0,
      cancelId: 0,
    });
    if (response !== 1 || selected !== file) return null;
    return compileEntries(selected, componentEntries(project));
  });
  ipcMain.handle("project:save", async (event, project) => {
    if (event.senderFrame !== win.webContents.mainFrame || !file)
      throw Error("Open a project.");
    await saveProject(file, project);
  });
  await win.loadFile(
    fileURLToPath(new URL("../../dist/index.html", import.meta.url)),
  );
  app.on("window-all-closed", () => app.quit());
});
