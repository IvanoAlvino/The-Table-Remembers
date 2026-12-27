// The app logo: a meeple that folds in the middle, like a map. The tile below
// it is in globals.css. scripts/icons.mjs has the same shapes for the icons.
export function Logo() {
  return (
    <svg className="logo" viewBox="56 64 400 400" aria-hidden="true">
      <path d="M256 104V352L230 408C225 419 218 424 206 424H152C132 424 122 410 130 392C142 368 164 340 172 308C114 308 88 300 88 276C88 240 146 212 195 199C191 190 188 180 188 168C188 132 216 104 256 104Z" />
      <path
        opacity="0.64"
        d="M256 104V352L282 408C287 419 294 424 306 424H360C380 424 390 410 382 392C370 368 348 340 340 308C398 308 424 300 424 276C424 240 366 212 317 199C321 190 324 180 324 168C324 132 296 104 256 104Z"
      />
    </svg>
  );
}
