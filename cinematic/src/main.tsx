import { createRoot } from 'react-dom/client'
import { useState, useEffect } from 'react'
import { assemble, type Experience } from './property'
import App from './App'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './style.css'

function Boot() {
  const [data, setData] = useState<Experience>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort(), 10000)
    fetch('./media.json', { cache: 'no-cache', signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Missing media register')
        return response.json()
      })
      .then((raw) => setData(assemble(raw)))
      .catch((error) => {
        console.error(error)
        setFailed(true)
      })
      .finally(() => clearTimeout(timer))
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [])
  if (data) return <App experience={data} />
  return (
    <div className="boot" role="status">
      {failed ? (
        <>
          The residence could not load. <button onClick={() => location.reload()}>Retry</button>
        </>
      ) : (
        'Opening Aster…'
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Boot />)
