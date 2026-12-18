import "react";

// Lets style={{ "--wait": "200ms" }} pass TypeScript. --wait delays an animation in globals.css.
declare module "react" {
  interface CSSProperties {
    "--wait"?: string;
  }
}
