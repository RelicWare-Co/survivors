# Folder structure

- `src` - source code for your KAPLAY project in TypeScript
- `dist` - distribution folder, contains your index.html, built js bundle and static assets


## Development

```sh
$ bun run dev
```

will start a dev server at http://localhost:3001

## Distribution

```sh
$ bun run build
```

will build your TypeScript files into `dist/`

```sh
$ bun run zip
```

will build your game and package into a .zip file, you can upload to your server or itch.io / newground etc.
