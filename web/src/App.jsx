import { useEffect, useRef, useState } from 'react'
import Viewer from './Viewer.jsx'

export default function App() {
  const [files, setFiles] = useState([])
  const [thumbs, setThumbs] = useState({})
  const [index, setIndex] = useState(0)
  const [src, setSrc] = useState(null)
  const [info, setInfo] = useState({})
  const [command, setCommand] = useState(null)
  const [batch, setBatch] = useState(0)
  const run = useRef(0)
  const api = () => window.pywebview.api
  const update = next => setInfo(old => ({ ...old, ...next }))
  const step = d => setIndex(i => Math.max(0, Math.min(files.length - 1, i + d)))

  async function open() {
    const names = await api().open_folder()
    if (!names) return
    const id = ++run.current
    setFiles(names); setThumbs({}); setIndex(0); setSrc(null); setBatch(id)
    for (let i = 0; i < names.length && id === run.current; i++) {
      const url = await api().thumbnail(i)
      if (id === run.current) setThumbs(t => ({ ...t, [i]: url }))
    }
  }

  useEffect(() => {
    let live = true
    setSrc(null)
    if (files.length) api().image(index).then(url => live && setSrc(url))
    return () => { live = false }
  }, [batch, index])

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
  }, [files])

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
        {files.map((name, i) => (
          <button key={name} className={i === index ? 'on' : ''} onClick={() => setIndex(i)}>
            {thumbs[i] ? <img src={thumbs[i]} alt="" /> : <span />}{name}
          </button>
        ))}
      </aside>
      <Viewer src={src} command={command} onInfo={update} />
      <footer>
        <b>{files.length ? `${files[index]}  (${index + 1} of ${files.length})` : 'Open a folder (Ctrl+O)'}</b>
        {info.w > 0 && <span>{info.w} × {info.h}</span>}
        {info.x !== undefined && <span>x {info.x}, y {info.y}</span>}
        <span>{Math.round((info.zoom || 1) * 100)}%</span>
      </footer>
    </div>
  )
}
