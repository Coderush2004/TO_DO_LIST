/* app.js handles frontend logic: fetch tasks, add, edit, delete */

// Generic fetch wrapper
async function api(endpoint, method='GET', body=null){
  const opts = {method, headers:{'Content-Type':'application/json'}}
  if(body) opts.body = JSON.stringify(body)
  const res = await fetch(endpoint, opts)
  if(!res.ok){
    const text = await res.text()
    throw new Error(text || res.status)
  }
  return res.json()
}

// Helper to create DOM elements
function el(tag, props={}, ...children){
  const e = document.createElement(tag)
  Object.entries(props).forEach(([k,v])=>{
    if(k==='class') e.className = v
    else if(k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v)
    else e.setAttribute(k, v)
  })
  for(const c of children){
    if(typeof c === 'string') e.appendChild(document.createTextNode(c))
    else if(c) e.appendChild(c)
  }
  return e
}

// Load tasks from server
async function fetchAndRender(){
  const list = document.getElementById('tasks')
  list.innerHTML = 'Loading...'
  try{
    const tasks = await api('/api/tasks')
    list.innerHTML = ''
    tasks.forEach(renderTask)
  }catch(err){
    list.innerHTML = 'Could not load tasks.'
    console.error(err)
  }
}

// Render a single task
function renderTask(task){
  const list = document.getElementById('tasks')
  const li = el('li',{class: 'task' + (task.done? ' done':'')})

  // Checkbox to mark done/undone
  const checkbox = el('input',{type:'checkbox',checked:task.done,onchange:async ()=>{
    try{ await api(`/api/tasks/${task.id}`, 'PUT', {done: checkbox.checked}); fetchAndRender() }catch(e){alert('Failed')}
  }})

  // Task title + timestamp
  const title = el('div',{class:'title'}, task.title)
  const meta = el('small',{class:'meta'}, new Date(task.created_at).toLocaleString())

  // Edit and delete buttons
  const editBtn = el('button',{class:'icon-btn',onclick:()=>{
    const newTitle = prompt('Edit task title', task.title)
    if(newTitle!=null){ api(`/api/tasks/${task.id}`,'PUT',{title:newTitle}).then(fetchAndRender).catch(()=>alert('Failed')) }
  }}, '✏️')
  const delBtn = el('button',{class:'icon-btn',onclick:()=>{
    if(confirm('Delete this task?')) api(`/api/tasks/${task.id}`,'DELETE').then(fetchAndRender).catch(()=>alert('Failed'))
  }}, '🗑️')

  const left = el('div',{}, checkbox)
  const center = el('div',{style:'flex:1'}, title, el('div',{}, meta))
  li.append(left, center, editBtn, delBtn)
  list.appendChild(li)
}

// Run when page loads
window.addEventListener('DOMContentLoaded', ()=>{
  fetchAndRender()
  document.getElementById('addForm').addEventListener('submit', async (e)=>{
    e.preventDefault()
    const input = document.getElementById('newTask')
    const value = input.value.trim()
    if(!value) return
    try{
      await api('/api/tasks','POST',{title:value})
      input.value = ''
      fetchAndRender()
    }catch(err){alert('Could not add task')}
  })
})
