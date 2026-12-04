/** Static-export-safe routes (path + ?id=) for Capacitor / `output: "export"`. */

export function activityPath(id: string) {
  return `/activities/detail/?id=${encodeURIComponent(id)}`;
}

export function activityEditPath(id: string) {
  return `/activities/edit/?id=${encodeURIComponent(id)}`;
}

export function agentPath(id: string) {
  return `/agents/detail/?id=${encodeURIComponent(id)}`;
}

export function agentEditPath(id: string) {
  return `/agents/edit/?id=${encodeURIComponent(id)}`;
}

export function agentStatementPath(id: string) {
  return `/agents/statement/?id=${encodeURIComponent(id)}`;
}
