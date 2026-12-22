export const NAVIGATION_EVENT = "seraphe:navigation-start";

export interface NavigationDetail {
  url: string;
  type: "push" | "replace" | "traverse";
}
