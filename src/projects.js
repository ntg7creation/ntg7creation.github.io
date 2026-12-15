import { defineAsyncComponent, shallowReactive } from 'vue'
import { chat, rail } from './replays.js'
import { createTour } from './tour.js'

// Array order is display order. Unfeatured projects stay listed below the album.
// Set hidden to true to remove a project from both navigation and routing.
export const projects = [
  {
    slug: 'roniella-tours',
    backdrop: 'contours',
    title: 'Roniella Tours',
    category: 'Tour company website',
    demoUrl: 'https://roniella-web.vercel.app/',
    featured: true,
    hidden: false,
    tags: ['React Router', 'Express', 'Supabase'],
    art: '/roniella.webp',
    tour: createTour([
      { city: 'Samarkand', country: 'Uzbekistan', art: '/roniella.webp' },
      { city: 'Beijing', country: 'China', art: '/roniella-beijing.webp' },
      { city: 'Athens', country: 'Greece', art: '/roniella-athens.webp' },
    ]),
    summary: 'I built the Roniella Tours website so the owner could update a trip from his phone. He opens the itinerary his customers see, edits it like a document and taps Save.',
    scene: () => import('./scenes/roniella.js'),
    study: defineAsyncComponent(() => import('./studies/Roniella.vue')),
  },
  {
    slug: 'warehouse-mas',
    backdrop: 'isometric',
    title: 'Warehouse MAS',
    featured: true,
    hidden: false,
    tags: ['Python', 'Pyodide', 'React', 'Three.js'],
    art: '/warehouse.webp',
    summary: 'I built a warehouse simulator to see what happens when every robot takes the shortest route. A shortcut for one robot can turn into a traffic jam for everyone else.',
    demoUrl: 'https://multi-agent-systems-engineering-war.vercel.app/3d',
    demoLabel: 'Open 3D demo',
    scene: () => import('./scenes/warehouse.js'),
    study: defineAsyncComponent(() => import('./studies/Warehouse.vue')),
  },
  {
    slug: 'chat-wrapper',
    backdrop: 'tide',
    title: 'ChatWrapper',
    featured: true,
    hidden: false,
    tags: ['React', 'Express', 'OpenAI'],
    art: '/pipebeard.webp',
    summary: 'ChatWrapper adds a chatbot to a website with one script. I can give each bot a different voice, choose what it can answer and set rules for when it should say “I don’t know.”',
    screenshots: [
      {
        title: 'Playground',
        src: '/chatwrapper/setup.png', width: 2000, height: 1692,
        alt: 'The ChatWrapper playground shows a Pipebeard Support conversation alongside the rules and embed code.',
        caption: 'I use the playground to try a question and see why the bot answered the way it did.',
      },
      {
        title: 'Embedded widget',
        src: '/chatwrapper/host.png', width: 2324, height: 1400,
        alt: 'Pipebeard Support open in the corner of the Harbor Hardware demo site.',
        caption: 'Here’s the same chat widget on a sample hardware store’s website.',
      },
    ],
    replay: chat,
    scene: () => import('./scenes/chat.js'),
    study: defineAsyncComponent(() => import('./studies/Chat.vue')),
  },
  {
    slug: 'mcp-multi-agent',
    backdrop: 'network',
    title: 'MCP Multi-Agent',
    featured: true,
    hidden: false,
    tags: ['Node.js', 'MCP', 'Zod'],
    art: '/northport.webp',
    summary: 'Which train goes to Northport, and how much are two tickets? I built a trip planner where one agent finds the train and asks another for the fare.',
    replay: rail,
    scene: () => import('./scenes/rail.js'),
    study: defineAsyncComponent(() => import('./studies/Rail.vue')),
  },
  {
    slug: 'turbopi-patrol',
    backdrop: 'circuit',
    title: 'TurboPi Patrol',
    featured: true,
    hidden: false,
    tags: ['Embedded', 'Raspberry Pi', 'ROS 2', 'Embedded programming', 'Python', 'OpenCV'],
    art: '/turbopi.webp',
    summary: 'To give TurboPi a patrol route, I place colored markers around a room and pick the order on a dashboard. The robot uses its camera to find each stop.',
    scene: () => import('./scenes/turbopi.js'),
    study: defineAsyncComponent(() => import('./studies/TurboPi.vue')),
  },
  {
    slug: 'pivot-motion-studio',
    backdrop: 'trails',
    title: 'Pivot Motion Studio',
    category: 'Game animation',
    status: 'Clip replay',
    featured: true,
    hidden: false,
    tags: ['TypeScript', 'Three.js', 'Skeletal animation'],
    art: '/pivot.webp',
    summary: 'Pivot helps me prototype 3D character animations. I can test a rough version of a move in my game, keep building and polish the animation later.',
    demoUrl: 'https://pivot-motion-studio.vercel.app/',
    demoLabel: 'Open Pivot',
    repoUrl: 'https://github.com/ntg7creation/pivot-motion-studio',
    playback: shallowReactive({ paused: false }),
    scene: () => import('./scenes/pivot.js'),
    study: defineAsyncComponent(() => import('./studies/Pivot.vue')),
  },
].filter(project => !project.hidden)

export const featured = projects.filter(project => project.featured)
export const projectUrl = project => '/projects/' + project.slug
export const projectLabel = project => [project.category, project.status].filter(Boolean).join(' · ')
export const findProject = path => projects.find(project => projectUrl(project) === path.replace(/\/$/, ''))
