import { copyFile, mkdir } from 'node:fs/promises'
import { projects, projectUrl } from '../src/projects.js'

// GitHub Pages serves files directly. Give each public project its own entry
// so a refresh reaches Vue with HTTP 200, even without a server rewrite.
for (const project of projects) {
  const folder = 'dist' + projectUrl(project)
  await mkdir(folder, { recursive: true })
  await copyFile('dist/index.html', folder + '/index.html')
}
await copyFile('dist/index.html', 'dist/404.html')
