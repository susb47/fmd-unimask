import { useEffect, useRef, useState } from 'react'
import Viewer from './Viewer.jsx'
import Tree, { included } from './Tree.jsx'

export default function App() {
  const [files, setFiles] = useState([])
  const [off, setOff] = useState(new Set())
  const [index, setIndex] = useState(0)
  const [src, setSrc] = useState(null)
  const [info, setInfo] = useState({})
  const [command, setCommand] = useState(null)
  const [batch, setBatch] = useState(0)
  const run = useRef(0)
  const api = () => window.pywebview.api
  const update = next => setInfo(old => ({ ...old, ...next }))
  const active = files.map((_, i) => i).filter(i => included(files[i], off))
  const place = active.indexOf(index)
  const step = d => { const next = active[place + d]; if (next !== undefined) setIndex(next) }

  async function open() {
    const names = await api().open_folder()
    if (!names) return
    setFiles(names); setOff(new Set()); setIndex(0); setSrc(null); setBatch(++run.current)
  }

  function toggle(path) {
    const next = new Set(off)
    next.has(path) ? next.delete(path) : next.add(path)
    setOff(next)
    if (files.length && !included(files[index], next)) {
      const first = files.findIndex(f => included(f, next))
      if (first >= 0) setIndex(first)
    }
  }

  useEffect(() => {
    let live = true
    setSrc(null)
    if (files.length && active.length) api().image(index).then(url => live && setSrc(url))
    return () => { live = false }
  }, [batch, index, active.length > 0])

  useEffect(() => {
    const key = e => {
      if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); open() }
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key.toLowerCase() === 'f') setCommand({ type: 'fit' })
      else if (e.key === '1') setCommand({ type: 'actual' })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [files, index, off])

  return (
    <div className="app">
      <header>
        <button onClick={open}>Open folder</button>
        <button onClick={() => step(-1)}>Previous</button>
        <button onClick={() => step(1)}>Next</button>
        <button onClick={() => setCommand({ type: 'fit' })}>Fit</button>
        <button onClick={() => setCommand({ type: 'actual' })}>100%</button>
      </header>
      <aside>
        <Tree key={batch} files={files} off={off} index={index} onPick={setIndex} onToggle={toggle} />
      </aside>
      <Viewer src={src} command={command} onInfo={update} />
      <footer>
        <b>{place >= 0 ? `${files[index]}  (${place + 1} of ${active.length})` : files.length ? 'No folder selected' : 'Open a folder (Ctrl+O)'}</b>
        {info.w > 0 && <span>{info.w} × {info.h}</span>}
        {info.x !== undefined && <span>x {info.x}, y {info.y}</span>}
        <span>{Math.round((info.zoom || 1) * 100)}%</span>
      </footer>
    </div>
  )
}
