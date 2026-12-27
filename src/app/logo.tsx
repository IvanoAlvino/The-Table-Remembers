import icon from "./icon.svg";

// The app logo is the same file as the browser icon. scripts/icons.mjs makes it.
export function Logo() {
  return <img className="logo" src={icon.src} alt="" />;
}
