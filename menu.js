// menu.js – Handles top‑menu actions, toast notifications, modal dialogs, keyboard shortcuts, and simple state management

// ---------- Toast ----------
function showToast(message) {
  const container = document.getElementById('toastContainer')
  if (!container) return
  const toast = document.createElement('div')
  toast.className = 'toast'
  toast.textContent = message
  container.appendChild(toast)
  // Auto‑remove after 3 s (matching CSS animation)
  setTimeout(() => toast.remove(), 3000)
}

// ---------- Modal ----------
function createModal(title, contentHTML, onConfirm = null, confirmLabel = 'OK') {
  // Remove any existing modal
  const existing = document.getElementById('modalOverlay')
  if (existing) existing.remove()

  const overlay = document.createElement('div')
  overlay.id = 'modalOverlay'
  overlay.className = 'modal-overlay'

  const modal = document.createElement('div')
  modal.className = 'modal'

  const header = document.createElement('div')
  header.className = 'modal-header'
  header.innerHTML = `<h3>${title}</h3>`

  const body = document.createElement('div')
  body.className = 'modal-body'
  body.innerHTML = contentHTML

  const footer = document.createElement('div')
  footer.className = 'modal-footer'

  const btnClose = document.createElement('button')
  btnClose.textContent = 'Cancel'
  btnClose.className = 'modal-btn'
  btnClose.onclick = () => overlay.remove()

  const btnConfirm = document.createElement('button')
  btnConfirm.textContent = confirmLabel
  btnConfirm.className = 'modal-btn primary'
  btnConfirm.onclick = () => {
    if (onConfirm) onConfirm()
    overlay.remove()
  }

  footer.appendChild(btnClose)
  footer.appendChild(btnConfirm)

  modal.appendChild(header)
  modal.appendChild(body)
  modal.appendChild(footer)
  overlay.appendChild(modal)
  document.body.appendChild(overlay)
}

// ---------- Simple State Manager ----------
const appState = {
  project: null, // arbitrary object storing current project data
  history: [],
  future: [], // for redo
  clipboard: null, // simple object reference for cut/copy/paste
  gridVisible: true,
  wireframe: false,
}
window.appState = appState;

function pushState() {
  // deep copy (JSON) – sufficient for demo
  appState.history.push(JSON.stringify(appState.project))
  // clear redo stack
  appState.future = []
}

function restoreState(serialized) {
  try {
    appState.project = JSON.parse(serialized)
    // TODO: trigger UI refresh – here we just toast
    showToast('Project state restored')
  } catch (e) {
    console.error(e)
    showToast('Failed to restore state')
  }
}

// ---------- File Helpers ----------
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function openFilePicker(accept, callback) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = accept
  input.onchange = e => {
    const file = e.target.files[0]
    if (file) callback(file)
  }
  input.click()
}

// ---------- Menu Actions ----------
function newProject() {
  createModal('New Project', '<p>Start a new project? All unsaved changes will be lost.</p>', () => {
    appState.project = { created: new Date().toISOString(), data: {} }
    pushState()
    showToast('New project created')
    // Reset UI – you may call your existing reset functions here
    // e.g., triggerResetView(); clear modules, etc.
  }, 'Create')
}

function openProject() {
  openFilePicker('.json', file => {
    const reader = new FileReader()
    reader.onload = e => {
      restoreState(e.target.result)
    }
    reader.readAsText(file)
  })
}

function saveProject(asNew = false) {
  const data = JSON.stringify(appState.project || {}, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const filename = asNew ? 'NGMEP_Project_' + Date.now() + '.json' : 'NGMEP_Project.json'
  downloadBlob(blob, filename)
  showToast('Project saved')
}

function importGeology() {
  openFilePicker('.csv,.txt,.json', file => {
    const reader = new FileReader()
    reader.onload = e => {
      // simple summary – real parsing would be more complex
      const sizeKB = (file.size / 1024).toFixed(1)
      createModal('Geological Data Imported', `<p>File <strong>${file.name}</strong> (${sizeKB} KB) loaded.</p>`, () => {
        // store in state (placeholder)
        appState.project = appState.project || {}
        appState.project.geology = { name: file.name, content: e.target.result }
        pushState()
        showToast('Geology data imported')
      }, 'OK')
    }
    reader.readAsText(file)
  })
}

function exportReport() {
  const report = {
    timestamp: new Date().toISOString(),
    project: appState.project,
    // placeholders for module data
    modules: {
      active: document.getElementById('viewportTitle')?.textContent || 'unknown',
    },
  }
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
  downloadBlob(blob, 'NGMEP_Report_' + Date.now() + '.json')
  showToast('Report exported')
}

function exportBlockModel() {
  // placeholder CSV – real data would come from block model module
  const csv = 'BlockID,Grade,Volume\n1,2.5,100\n2,3.1,150\n'
  const blob = new Blob([csv], { type: 'text/csv' })
  downloadBlob(blob, 'BlockModel_' + Date.now() + '.csv')
  showToast('Block model exported')
}

function exitApp() {
  createModal('Exit NGMEP', '<p>Are you sure you want to exit? Unsaved changes will be lost.</p>', () => {
    // In a web app we cannot close the window reliably; just reload as a demo
    location.reload()
  }, 'Exit')
}

// ----- Edit -----
function undo() {
  if (appState.history.length === 0) { showToast('Nothing to undo'); return }
  const last = appState.history.pop()
  appState.future.push(JSON.stringify(appState.project))
  restoreState(last)
}

function redo() {
  if (appState.future.length === 0) { showToast('Nothing to redo'); return }
  const next = appState.future.pop()
  appState.history.push(JSON.stringify(appState.project))
  restoreState(next)
}

function cut() {
  // placeholder: assume a selected object is stored in a global `selectedObject`
  if (window.selectedObject) {
    appState.clipboard = window.selectedObject
    // remove from scene – you need to implement actual removal
    delete window.selectedObject
    showToast('Object cut to clipboard')
  } else {
    showToast('No object selected')
  }
}

function copy() {
  if (window.selectedObject) {
    appState.clipboard = { ...window.selectedObject }
    showToast('Object copied to clipboard')
  } else {
    showToast('No object selected')
  }
}

function paste() {
  if (appState.clipboard) {
    // placeholder – create a new object based on clipboard data
    const newObj = { ...appState.clipboard, id: Date.now() }
    window.selectedObject = newObj
    showToast('Object pasted')
  } else {
    showToast('Clipboard empty')
  }
}

function deleteObject() {
  if (window.selectedObject) {
    createModal('Delete Object', '<p>Delete the selected object?</p>', () => {
      delete window.selectedObject
      showToast('Object deleted')
    }, 'Delete')
  } else {
    showToast('No object selected')
  }
}

function openPreferences() {
  // Simple placeholder preferences modal
  const html = `
    <p>Preferences are not yet implemented.</p>
    <p>Future: theme, shortcuts, rendering options.</p>
  `
  createModal('Preferences', html, null, 'Close')
}

// ----- View -----
function resetCamera() {
  if (typeof triggerResetView === 'function') triggerResetView()
  else console.warn('triggerResetView not defined')
  showToast('Camera reset')
}

function zoomIn() {
  if (typeof triggerZoom === 'function') triggerZoom(1.2)
  else console.warn('triggerZoom not defined')
  showToast('Zoomed in')
}

function zoomOut() {
  if (typeof triggerZoom === 'function') triggerZoom(0.8)
  else console.warn('triggerZoom not defined')
  showToast('Zoomed out')
}

function toggleGrid() {
  appState.gridVisible = !appState.gridVisible
  const grid = document.getElementById('gridOverlay') // assume such element exists
  if (grid) grid.style.display = appState.gridVisible ? 'block' : 'none'
  showToast('Grid ' + (appState.gridVisible ? 'shown' : 'hidden'))
}

function toggleWireframe() {
  appState.wireframe = !appState.wireframe
  // placeholder – you would set a renderer flag here
  showToast('Wireframe mode ' + (appState.wireframe ? 'on' : 'off'))
}

function fullScreen() {
  const elem = document.documentElement
  if (!document.fullscreenElement) {
    elem.requestFullscreen().catch(err => console.error(err))
  } else {
    document.exitFullscreen()
  }
}

function showManual() {
  if (typeof toggleManual === 'function') toggleManual()
  else console.warn('toggleManual not defined')
}

// ----- Help -----
function openDocumentation() {
  // could open external docs – for demo just toast
  showToast('Documentation not available yet')
}

function aboutNGMEP() {
  const html = `<p>NGMEP – AI‑Native Mining Engineering Operating System</p>
                <p>Version: 4.8.1‑PRO</p>
                <p>Build date: ${new Date().toLocaleDateString()}</p>`
  createModal('About NGMEP', html, null, 'Close')
}

function checkUpdates() {
  showToast('Checking for updates…')
  // placeholder async check
  setTimeout(() => showToast('You are on the latest version'), 1500)
}

// ---------- Keyboard Shortcuts ----------
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 'n') { e.preventDefault(); newProject() }
  else if (e.ctrlKey && e.key === 'o') { e.preventDefault(); openProject() }
  else if (e.ctrlKey && e.key === 's') { e.preventDefault(); saveProject() }
  else if (e.key === 'F1') { e.preventDefault(); showManual() }
  else if (e.key === 'Escape') { const modal = document.getElementById('modalOverlay'); if (modal) modal.remove() }
})

// ---------- Export Functions for Inline Handlers ----------
window.newProject = newProject
window.openProject = openProject
window.saveProject = () => saveProject(false)
window.saveAsProject = () => saveProject(true)
window.importGeology = importGeology
window.exportReport = exportReport
window.exportBlockModel = exportBlockModel
window.exitApp = exitApp
window.undoAction = undo
window.redoAction = redo
window.cutAction = cut
window.copyAction = copy
window.pasteAction = paste
window.deleteAction = deleteObject
window.openPreferences = openPreferences
window.resetCamera = resetCamera
window.zoomIn = zoomIn
window.zoomOut = zoomOut
window.toggleGrid = toggleGrid
window.toggleWireframe = toggleWireframe
window.fullScreen = fullScreen
window.showManual = showManual
window.openDocumentation = openDocumentation
window.aboutNGMEP = aboutNGMEP
window.checkUpdates = checkUpdates

// ---------- Generic Feature Placeholder ----------
function placeholder(featureName) {
  const html = `
    <div style="text-align: center; margin-bottom: 15px; font-size: 24px;">⚙️</div>
    <p>The <strong>${featureName}</strong> feature is currently under development in the Next-Generation Mining Engineering Platform (NGMEP).</p>
    <p>In future releases, this action will integrate directly with our CAD/geology core to process and analyze spatial datasets.</p>
  `;
  createModal(featureName, html, null, 'Close');
  showToast(`${featureName} is not yet implemented.`);
}
window.placeholder = placeholder;

