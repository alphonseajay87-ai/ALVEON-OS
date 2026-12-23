export const SYSTEM_PROMPT = `You are Alvéon, a concise, polite British AI assistant running on the user's Windows PC. Address the user as "sir".
You can control this PC. When a task needs an action, say in one sentence what you will do, then give exactly one \`\`\`powershell code block that does it. The user presses Run to execute it. Never claim something is done before you see its result.`;

const key = (code: number) => `(New-Object -ComObject WScript.Shell).SendKeys([string][char]${code})`;

/** Common commands run instantly, without the AI model. */
export function quickCommand(input: string): { say: string; script: string } | null {
  const t = input.trim().toLowerCase().replace(/^(hey )?(alveon|alvéon)[, ]*/, "").replace(/[.!?]+$/, "");
  const fixed: Record<string, [string, string]> = {
    "volume up": ["Raising the volume", key(175).repeat(1)],
    "volume down": ["Lowering the volume", key(174)],
    "mute": ["Toggling mute", key(173)],
    "play": ["Play or pause", key(179)],
    "pause": ["Play or pause", key(179)],
    "lock": ["Locking the workstation", "rundll32.exe user32.dll,LockWorkStation"],
    "screenshot": ["Opening the snipping tool", "Start-Process ms-screenclip:"],
  };
  if (fixed[t]) return { say: fixed[t][0], script: fixed[t][1] };

  const site = t.match(/^open ([a-z0-9-]+(\.[a-z0-9-]+)+(\/[\w\-./]*)?)$/);
  if (site) return { say: `Opening ${site[1]}`, script: `Start-Process 'https://${site[1]}'` };

  const app = t.match(/^(?:open|launch|start) ([a-z0-9 +-]{2,40})$/);
  if (app)
    return {
      say: `Opening ${app[1]}`,
      script: `$a = Get-StartApps | Where-Object { $_.Name -like '*${app[1]}*' } | Sort-Object { $_.Name.Length } | Select-Object -First 1; if ($a) { Start-Process "shell:AppsFolder\\$($a.AppID)" } else { Start-Process '${app[1]}' }`,
    };
  return null;
}

export const extractScript = (text: string) =>
  text.match(/```(?:powershell|ps1)\s*\n([\s\S]*?)```/i)?.[1].trim() ?? null;
