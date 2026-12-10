import './style.css'
import App from './App.svelte'
import { initTheme } from './themes'

initTheme()

const app = new App({
  target: document.getElementById('app')
})

export default app
