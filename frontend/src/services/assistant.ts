export const SYSTEM_PROMPT = `You are ALVÉON, a concise, polite British AI assistant running on the user's Windows PC. Address the user as "sir". Keep answers short.
You can control this PC.
To play music reply with only: PLAY: <song or artist>
To search Google reply with only: SEARCH: <query>
To open an app or website reply with only: OPEN: <name>
For any other task on the PC, say in one sentence what you will do, then give exactly one \`\`\`powershell code block. The user confirms before it runs. Never claim something is done before you see its result.`;

export interface Command {
  say: string;
  script?: string;
  /** song to start on YouTube */
  play?: string;
  /** needs the user's OK first */
  confirm?: boolean;
}

const press = (code: number, times = 1) =>
  `$w = New-Object -ComObject WScript.Shell; 1..${times} | ForEach-Object { $w.SendKeys([string][char]${code}) }`;

export const setVolume = (percent: number) => {
  const up = Math.round(Math.min(Math.max(percent, 0), 100) / 2);
  return press(174, 50) + (up ? `; 1..${up} | ForEach-Object { $w.SendKeys([string][char]175) }` : "");
};

const openUrl = (url: string) => `Start-Process '${url.replace(/'/g, "%27")}'`;

const SITES: Record<string, string> = {
  google: "https://www.google.com",
  gmail: "https://mail.google.com",
  youtube: "https://www.youtube.com",
  calendar: "https://calendar.google.com",
  "google calendar": "https://calendar.google.com",
  drive: "https://drive.google.com",
  "google drive": "https://drive.google.com",
  maps: "https://maps.google.com",
  whatsapp: "https://web.whatsapp.com",
};

const FOLDERS = ["downloads", "documents", "desktop", "pictures", "music", "videos"];

/** Common commands run instantly, without the AI model. */
export function quickCommand(input: string): Command | null {
  const t = input.trim().replace(/^(hey |ok )?(jarvis|alveon|alvéon)[, ]*/i, "").replace(/[.!?]+$/, "").trim();
  const low = t.toLowerCase();

  const fixed: Record<string, Command> = {
    "volume up": { say: "Raising the volume", script: press(175, 5) },
    "volume down": { say: "Lowering the volume", script: press(174, 5) },
    mute: { say: "Toggling mute", script: press(173) },
    play: { say: "Play or pause", script: press(179) },
    pause: { say: "Play or pause", script: press(179) },
    next: { say: "Next track", script: press(176) },
    "next song": { say: "Next track", script: press(176) },
    previous: { say: "Previous track", script: press(177) },
    lock: { say: "Locking the workstation", script: "rundll32.exe user32.dll,LockWorkStation" },
    screenshot: { say: "Opening the snipping tool", script: "Start-Process ms-screenclip:" },
    shutdown: { say: "Shutting down the PC", script: "Stop-Computer", confirm: true },
    "shut down": { say: "Shutting down the PC", script: "Stop-Computer", confirm: true },
    restart: { say: "Restarting the PC", script: "Restart-Computer", confirm: true },
  };
  if (fixed[low]) return fixed[low];

  const vol = low.match(/^(?:set )?volume (?:to )?(\d{1,3}) ?%?$/);
  if (vol) return { say: `Volume at ${vol[1]} percent`, script: setVolume(Number(vol[1])) };

  const spotify = t.match(/^(?:play|joue|mets) (.+) on spotify$/i);
  if (spotify) return { say: `Searching Spotify for ${spotify[1]}`, script: openUrl(`spotify:search:${encodeURIComponent(spotify[1])}`) };

  const play = t.match(/^(?:play|put on|joue|mets) (.+?)(?: on youtube)?$/i);
  if (play) return { say: `Playing ${play[1]}`, play: play[1] };

  const search = t.match(/^(?:google|search(?: google)?(?: for)?|cherche) (.+)$/i);
  if (search) return { say: `Searching for ${search[1]}`, script: openUrl(`https://www.google.com/search?q=${encodeURIComponent(search[1])}`) };

  const open = low.match(/^(?:open|launch|start|ouvre|lance) (.+)$/);
  if (!open) return null;
  const name = open[1].replace(/^(my |the )/, "");

  if (SITES[name]) return { say: `Opening ${name}`, script: openUrl(SITES[name]) };
  if (FOLDERS.includes(name))
    return { say: `Opening ${name}`, script: `Start-Process explorer.exe "shell:${name === "documents" ? "Personal" : name === "downloads" ? "Downloads" : "My " + name}"`.replace("My desktop", "Desktop") };
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[\w\-./]*)?$/.test(name)) return { say: `Opening ${name}`, script: openUrl(`https://${name}`) };
  // letters, digits, spaces, + and - only, so the name cannot break out of the script
  if (/^[\p{L}\p{N} +-]{2,40}$/u.test(name))
    return {
      say: `Opening ${name}`,
      script: `$a = Get-StartApps | Where-Object { $_.Name -like '*${name}*' } | Sort-Object { $_.Name.Length } | Select-Object -First 1; if ($a) { Start-Process "shell:AppsFolder\\$($a.AppID)" } else { Start-Process '${name}' }`,
    };
  return null;
}

export const extractScript = (text: string) =>
  text.match(/```(?:powershell|ps1)\s*\n([\s\S]*?)```/i)?.[1].trim() ?? null;
