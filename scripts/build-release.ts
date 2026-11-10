// Build on the target OS; native desktop dependencies are platform-specific.
if (process.platform === 'linux') {
  const daemon = Bun.spawnSync(['cargo', 'build', '--release', '-p', 'blinky-daemon'], { stdout: 'inherit', stderr: 'inherit' });
  if (daemon.exitCode !== 0) process.exit(daemon.exitCode || 1);
}
const child = Bun.spawn([process.execPath, 'tauri', 'build', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    BLINKY_TRANSPORT_MODE: 'release',
    VITE_BLINKY_TRANSPORT_MODE: 'release',
  },
  stdout: 'inherit',
  stderr: 'inherit',
});

process.exit(await child.exited);
