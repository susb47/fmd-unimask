import { useEffect, useRef, useState } from 'react'

// A file is included unless one of its folders is unticked ('' is the top folder).
export function included(file, off) {
  const parts = file.split('/').slice(0, -1)
  return !off.has('') && parts.every((_, i) => !off.has(parts.slice(0, i + 1).join('/')))
}

function build(files) {
  const root = { name: 'All folders', path: '', dirs: {}, files: [] }
  files.forEach((file, i) => {
    const parts = file.split('/')
    const name = parts.pop()
    let node = root
    parts.forEach((part, d) => {
      node = node.dirs['/' + part] ||= { name: part, path: parts.slice(0, d + 1).join('/'), dirs: {}, files: [] }
    })
    node.files.push({ i, name })
  })
  return root
}

function File({ i, name, on, dim, onPick }) {
  const ref = useRef(null)
  const [thumb, setThumb] = useState(null)
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watch.disconnect()
      window.pywebview.api.thumbnail(i).then(setThumb)
    })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [i])
  return (
    <button ref={ref} disabled={dim} className={on ? 'file on' : 'file'} onClick={() => onPick(i)}>
      {thumb ? <img src={thumb} alt="" /> : <span />}{name}
    </button>
  )
}

function Folder({ node, dim, ...props }) {
  const [open, setOpen] = useState(true)
  const ticked = !props.off.has(node.path)
  const hidden = dim || !ticked
  return (
    <div>
      <div className="folder">
        <button onClick={() => setOpen(!open)}>{open ? '▾' : '▸'}</button>
        <input type="checkbox" checked={ticked} disabled={dim} onChange={() => props.onToggle(node.path)} />
        <span onClick={() => setOpen(!open)}>{node.name}</span>
      </div>
      {open && <div className="children">
        {Object.values(node.dirs).map(d => <Folder key={d.path} node={d} dim={hidden} {...props} />)}
        {node.files.map(f => <File key={f.i} {...f} dim={hidden} on={f.i === props.index} onPick={props.onPick} />)}
      </div>}
    </div>
  )
}

export default function Tree({ files, ...props }) {
  return files.length ? <Folder node={build(files)} {...props} /> : null
}
