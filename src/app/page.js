"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getBasename,
  getQueryParts,
  getSearchTerm,
  normalize,
  sanitizeAgQuery
} from '@/lib/search'

export default function Home() {
  const [allFiles, setAllFiles] = useState([])
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [selectedPath, setSelectedPath] = useState('')
  const [fileContent, setFileContent] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [showResults, setShowResults] = useState(false)
  const searchStackRef = useRef(null)

  useEffect(() => {
    fetch('/api/files')
      .then((response) => response.json())
      .then((data) => setAllFiles(data.files ?? []))
      .catch(() => setAllFiles([]))
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query)
    }, 500)

    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!debouncedQuery) {
      setShowResults(false)
    }
  }, [debouncedQuery])

  const searchTerm = useMemo(() => getSearchTerm(debouncedQuery), [
    debouncedQuery
  ])

  const results = useMemo(() => {
    const normalizedQuery = normalize(searchTerm)
    if (!normalizedQuery) {
      return []
    }

    return allFiles.filter((path) =>
      normalize(getBasename(path)).includes(normalizedQuery)
    )
  }, [allFiles, searchTerm])

  useEffect(() => {
    if (results.length === 0) {
      setSelectedIndex(-1)
      return
    }

    if (selectedIndex < 0) {
      setSelectedIndex(0)
      return
    }

    if (selectedIndex >= results.length) {
      setSelectedIndex(results.length - 1)
    }
  }, [results, selectedIndex])

  const handleSelectFile = (overridePaths) => {
    const resolvedPaths = Array.isArray(overridePaths)
      ? overridePaths
      : overridePaths
        ? [overridePaths]
        : getQueryParts(query)

    if (resolvedPaths.length === 0) {
      return
    }

    const fetchTargets = resolvedPaths.map((part) => {
      if (part.startsWith('/')) {
        return part
      }
      if (part.includes('/')) {
        return `/${part}`
      }
      return allFiles.find((path) => getBasename(path) === part) ?? part
    })

    setSelectedPath(resolvedPaths.map(getBasename).join(', '))
    setIsLoading(true)
    setLoadError('')
    setFileContent('')
    Promise.all(
      fetchTargets.map((path) =>
        fetch(path).then((response) => {
          if (!response.ok) {
            throw new Error('Gagal memuat file.')
          }
          return response.text()
        })
      )
    )
      .then((texts) => {
        setFileContent(texts.join('\n'))
      })
      .catch(() => {
        setLoadError('File tidak bisa dimuat.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  const handleInputKeyDown = (event) => {
    if (event.key === 'Enter') {
      const trimmedQuery = query.trim()
      const isAgQuery = trimmedQuery.toLowerCase().startsWith('ag')
      if (isAgQuery) {
        event.preventDefault()
        const rawTerm = trimmedQuery.replace(/^ag\s*/i, '')
        const sanitizedTerm = sanitizeAgQuery(rawTerm)
        if (!sanitizedTerm) {
          setLoadError('Query ag kosong.')
          return
        }
        setSelectedPath(`ag "${sanitizedTerm}"`)
        setIsLoading(true)
        setLoadError('')
        setFileContent('')
        fetch(`/api/ag?query=${encodeURIComponent(sanitizedTerm)}`)
          .then((response) => {
            if (!response.ok) {
              throw new Error('Gagal menjalankan ag.')
            }
            return response.text()
          })
          .then((text) => {
            setFileContent(text)
          })
          .catch(() => {
            setLoadError('ag tidak bisa dijalankan.')
          })
          .finally(() => {
            setIsLoading(false)
          })
        return
      }
    }

    if (results.length === 0) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSelectedIndex((prev) => {
        if (prev < 0) {
          return 0
        }
        return Math.min(prev + 1, results.length - 1)
      })
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSelectedIndex((prev) => {
        if (prev < 0) {
          return results.length - 1
        }
        return Math.max(prev - 1, 0)
      })
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      if (selectedIndex < 0) {
        return
      }
      const path = results[selectedIndex]
      if (!path) {
        return
      }

      const currentParts = getQueryParts(query)
      const resolvedParts = currentParts.length > 0 ? currentParts : [path]
      resolvedParts[resolvedParts.length - 1] = path
      handleSelectFile(resolvedParts)

      const parts = query.split(',')
      parts.pop()
      const base = parts.join(',').trim()
      const filename = getBasename(path)
      const nextQuery = base ? `${base}, ${filename}` : `${filename}`
      setQuery(nextQuery)
      setShowResults(true)
    }

    if (event.key === ',') {
      event.preventDefault()
      if (selectedIndex < 0) {
        return
      }
      const path = results[selectedIndex]
      if (!path) {
        return
      }

      const currentParts = getQueryParts(query)
      const resolvedParts = currentParts.length > 0 ? currentParts : [path]
      resolvedParts[resolvedParts.length - 1] = path
      handleSelectFile(resolvedParts)

      const parts = query.split(',')
      parts.pop()
      const base = parts.join(',').trim()
      const filename = getBasename(path)
      const nextQuery = base ? `${base}, ${filename}, ` : `${filename}, `
      setQuery(nextQuery)
      setShowResults(true)
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      setShowResults(false)
    }
  }

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!searchStackRef.current) {
        return
      }

      if (!searchStackRef.current.contains(event.target)) {
        setShowResults(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
    }
  }, [])

  const handleCopy = async () => {
    if (!fileContent) {
      return
    }

    try {
      await navigator.clipboard.writeText(fileContent)
      setCopyStatus('Tersalin!')
      window.setTimeout(() => setCopyStatus(''), 1500)
    } catch (error) {
      setCopyStatus('Gagal menyalin')
      window.setTimeout(() => setCopyStatus(''), 1500)
    }
  }

  return (
    <div className="app-shell">
      <section className="left-panel">
        <h1 className="title">Find champions name:</h1>
        <div className="search-stack" ref={searchStackRef}>
          <input
            id="search-input"
            className="input"
            type="text"
            placeholder="Type here..."
            aria-label="Search input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            onFocus={() => setShowResults(true)}
          />
          <p className="hint">Multiple champions separated with commas</p>
          {showResults ? (
            <div className="results">
              {searchTerm ? (
                <div className="results-header">
                  <span>Results: {results.length}</span>
                  <span className="results-query">
                    Search term: {searchTerm}
                  </span>
                </div>
              ) : (
                <p className="empty">Type to start searching.</p>
              )}
              {searchTerm && results.length === 0 ? (
                <p className="empty">No results found.</p>
              ) : null}
              {results.length > 0 ? (
                <ul className="list">
                  {results.map((path, index) => (
                    <li
                      key={path}
                      className={`list-item${
                        index === selectedIndex ? ' is-selected' : ''
                      }`}
                    >
                      {getBasename(path)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
      <section className="right-panel">
        <div className="preview" id="content-preview" aria-live="polite">
          <div className="preview-toolbar">
            <button
              className="copy-button"
              type="button"
              onClick={handleCopy}
              disabled={!fileContent}
            >
              Copy
            </button>
            {copyStatus ? (
              <span className="copy-status">{copyStatus}</span>
            ) : null}
          </div>
          {isLoading ? (
            <p className="preview-empty">Memuat...</p>
          ) : loadError ? (
            <p className="preview-empty">{loadError}</p>
          ) : fileContent ? (
            <>
              <p className="preview-title">{selectedPath}</p>
              <pre className="preview-content">{fileContent}</pre>
            </>
          ) : (
            <p className="preview-empty">Tekan Enter untuk melihat isi.</p>
          )}
        </div>
      </section>
    </div>
  )
}
