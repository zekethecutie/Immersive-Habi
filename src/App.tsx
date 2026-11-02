import { useCallback, useEffect, useState } from 'react'
import Ambient from './components/Ambient'
import Collective from './components/Collective'
import Contact from './components/Contact'
import Cursor from './components/Cursor'
import Footer from './components/Footer'
import FlowLines from './components/FlowLines'
import Hero from './components/Hero'
import Labs from './components/Labs'
import Loader from './components/Loader'
import Nav from './components/Nav'
import Process from './components/Process'
import Scene from './components/Scene'
import Services from './components/Services'
import Space from './components/Space'
import ThreadCurtain from './components/ThreadCurtain'
import ThreadRail from './components/ThreadRail'
import Wardrobe from './components/Wardrobe'
import Work from './components/Work'
import { useLenis } from './lib/useLenis'
import { installScrollStore } from './lib/scrollStore'
import { installWarp } from './lib/warp'

export default function App() {
  const [loaded, setLoaded] = useState(false)
  const onLoadDone = useCallback(() => {
    setLoaded(true)
  }, [])

  useLenis(loaded)
  useEffect(() => {
    installScrollStore()
    installWarp()
  }, [])

  return (
    <div className="relative min-h-screen">
      <Ambient />
      <Scene />
      <FlowLines />
      <Cursor />
      <ThreadRail />
      <Nav />
      <ThreadCurtain />

      <main>
        <Hero ready={loaded} />

        <Work />
        <Labs />
        <Space />
        <Services />
        <Wardrobe />
        <Process />
        <Collective />
        <Contact />
      </main>

      <Footer />

      {!loaded && <Loader onDone={onLoadDone} />}
    </div>
  )
}
