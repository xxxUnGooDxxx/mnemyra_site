// Demo data is memory-only and never sent to any server.
function createDemoModel(date = new Date()) {
  const localDate = value => {
    const d = value instanceof Date ? value : new Date(value + 'T12:00:00');
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const dateObject = value => new Date(value + 'T12:00:00');
  const shift = (value, days) => {
    const d = dateObject(value);
    d.setDate(d.getDate() + days);
    return localDate(d);
  };
  const monthShift = (value, months) => {
    const d = dateObject(value);
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth()+months);
    d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));
    return localDate(d);
  };
  const weekStart = value => shift(value,-((dateObject(value).getDay()+6)%7));
  const today = localDate(date);
  let sequence = 100;
  const id = prefix => prefix + (++sequence);
  const clients = [
    {id:'c1',name:'Елена Смирнова',phone:'',tag:'Фотосессия',note:'Предпочитает утреннее время.',color:'mint'},
    {id:'c2',name:'Анна Белова',phone:'',tag:'Постоянные',note:'Уточнить детали проекта.',color:'violet'},
    {id:'c3',name:'Михаил Орлов',phone:'',tag:'Консультация',note:'Спросить о результате предыдущей встречи.',color:'peach'},
    {id:'c4',name:'Софья Лебедева',phone:'',tag:'Постоянные',note:'Обсудить следующий контакт.',color:'blue'}
  ];
  const tasks = [
    {id:'t1',client:'c2',title:'Отправить смету',date:today,time:'10:00',note:'Подготовить варианты.',done:false},
    {id:'t2',client:'c1',title:'Обсудить проект',date:today,time:'13:30',note:'Уточнить ожидания и сроки.',done:false},
    {id:'t3',client:'c3',title:'Позвонить клиенту',date:today,time:'15:30',note:'',done:false},
    {id:'t4',client:'c4',title:'Уточнить детали',date:today,time:'17:00',note:'',done:false},
    {id:'t7',client:null,title:'Купить материалы',date:today,time:'18:00',note:'Личное дело',done:false},
    {id:'t5',client:'c1',title:'Напомнить о встрече',date:shift(today,1),time:'09:30',note:'',done:false},
    {id:'t6',client:'c2',title:'Предложить повтор услуги',date:shift(today,3),time:'11:00',note:'',done:false}
  ];
  const templates=[
    {id:'sms1',name:'Напоминание о встрече',text:'Здравствуйте, {имя}! Напоминаю: {дело} — {дата} в {время}.'},
    {id:'sms2',name:'Подтверждение',text:'Здравствуйте, {имя}! Подтверждаю: {дело} — {дата} в {время}.'},
    {id:'sms3',name:'Просьба перезвонить',text:'Здравствуйте, {имя}! Пожалуйста, перезвоните, когда будет удобно.'}
  ];
  const prices = [
    {id:'p1',name:'Консультация',price:2500},
    {id:'p2',name:'Дополнительная работа',price:1200},
    {id:'p3',name:'Фотосессия',price:4500}
  ];
  const serviceHistory = [
    {id:'s1',client:'c1',name:'Консультация',date:shift(today,-5),quantity:1,price:2500,status:'paid'},
    {id:'s2',client:'c1',name:'Дополнительная работа',date:shift(today,-1),quantity:1,price:1200,status:'pending'}
  ];
  const clientById = key => clients.find(c=>c.id === key);
  const taskById = key => tasks.find(t=>t.id === key);
  const serviceById = key => serviceHistory.find(h=>h.id === key);
  const allTasks = () => tasks.slice().sort((a,b)=>(a.date+'T'+a.time).localeCompare(b.date+'T'+b.time));
  const queue = () => allTasks().filter(t=>!t.done);
  const overdue = () => queue().filter(t=>t.date<today || (t.date===today && t.time<'12:00'));
  const focus = () => queue().find(t=>t.date>today || (t.date===today && t.time>='12:00')) || queue()[0] || null;
  const notEmpty = (value,label,max=90) => {
    const s = String(value ?? '').trim();
    if (!s || s.length>max) throw new Error(label);
    return s;
  };
  const optional = (value,max) => String(value??'').trim().slice(0,max);
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(dateObject(value).getTime()) && localDate(dateObject(value))===value;
  const validTime = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  function saveClient(raw) {
    const prior = raw.id ? clientById(raw.id) : null;
    if (raw.id && !prior) throw new Error('Клиент не найден.');
    const saved = {id:prior?.id || id('c'),name:notEmpty(raw.name,'Введите имя клиента — до 80 символов.',80),
      phone:optional(raw.phone,35),tag:optional(raw.tag,35),note:optional(raw.note,240),
      color:prior?.color || ['mint','violet','peach','blue'][clients.length%4]};
    if(prior) Object.assign(prior,saved); else clients.push(saved);
    return saved;
  }
  function smsSchedule(date,time,amount,unit) {
    if(!validDate(date)||!validTime(time))throw new Error('Укажите дату и время дела.');
    const n=Number(amount),minutes=unit==='hours'?n*60:unit==='minutes'?n:NaN;
    if(!Number.isInteger(minutes)||minutes<1||minutes>525600)throw new Error('Укажите интервал от 1 минуты до 365 дней.');
    const d=new Date(date+'T'+time+':00');
    d.setMinutes(d.getMinutes()-minutes);
    const dateValue=localDate(d),timeValue=[String(d.getHours()).padStart(2,'0'),String(d.getMinutes()).padStart(2,'0')].join(':');
    if(dateValue+'T'+timeValue<=today+'T12:00')throw new Error('Время SMS уже прошло. Уменьшите интервал или перенесите дело.');
    return {date:dateValue,time:timeValue,minutes};
  }
  function saveTask(raw) {
    const personal=raw.scope==='personal';
    if(!personal&&!clientById(raw.client)) throw new Error('Выберите клиента.');
    const mode=personal?'off':(raw.smsMode||'off');
    if(!['off','manual','auto'].includes(mode)) throw new Error('Выберите способ напоминания.');
    const interval=raw.smsInterval==='custom'?'custom':String(raw.smsInterval||'60');
    if(!['60','1440','2160','custom'].includes(interval))throw new Error('Выберите интервал SMS.');
    const amount=interval==='custom'?raw.smsAmount:Number(interval),unit=interval==='custom'?raw.smsUnit:'minutes';
    const schedule=mode==='off'?null:smsSchedule(raw.date,raw.time,amount,unit);
    const sms=mode==='off'?null:{mode,...schedule,interval,amount:Number(amount),unit,text:notEmpty(raw.smsText,'Введите текст SMS — до 240 символов.',240),result:null};
    const prior=raw.id?taskById(raw.id):null;
    if(raw.id&&!prior)throw new Error('Дело не найдено.');
    if(!validDate(raw.date)||!validTime(raw.time))throw new Error('Укажите корректные дату и время.');
    const saved={id:prior?.id||id('t'),client:personal?null:raw.client,sms,title:notEmpty(raw.title,'Введите название дела — до 100 символов.',100),date:raw.date,time:raw.time,note:optional(raw.note,240),done:prior?.done||false};
    if(prior)Object.assign(prior,saved);else tasks.push(saved);
    return saved;
  }
  function saveService(raw) {
    if(!clientById(raw.client))throw new Error('Выберите клиента.');
    const prior=raw.id?serviceById(raw.id):null;
    if(raw.id&&!prior)throw new Error('Услуга не найдена.');
    if(!validDate(raw.date)||raw.date>today)throw new Error('Дата выполненной услуги не может быть позже сегодня.');
    const price=Number(raw.price),quantity=Number(raw.quantity);
    if(!Number.isFinite(price)||price<0||price>10000000||!Number.isInteger(quantity)||quantity<1||quantity>999)throw new Error('Проверьте цену и количество.');
    if(!['paid','pending','cancelled'].includes(raw.status))throw new Error('Выберите состояние оплаты.');
    const saved={id:prior?.id||id('s'),client:raw.client,name:notEmpty(raw.name,'Введите название услуги.',90),date:raw.date,quantity,price:Math.round(price*100)/100,status:raw.status};
    if(prior)Object.assign(prior,saved);else serviceHistory.push(saved);
    return saved;
  }
  function saveTemplate(raw) {
    const prior=raw.id?templates.find(t=>t.id===raw.id):null;
    if(raw.id&&!prior)throw new Error('Шаблон не найден.');
    const saved={id:prior?.id||id('sms'),name:notEmpty(raw.name,'Введите название шаблона — до 80 символов.',80),text:notEmpty(raw.text,'Введите текст шаблона — до 240 символов.',240)};
    if(prior)Object.assign(prior,saved);else templates.push(saved);
    return saved;
  }
  function smsPreview(text,t){
    const c=clientById(t.client);
    const values={'имя':c?.name||'','дата':validDate(t.date)?new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'}).format(dateObject(t.date)):'','время':t.time||'','дело':t.title||''};
    return String(text??'').replace(/\{(имя|дата|время|дело)\}/g,(_,key)=>values[key]);
  }
  function savePrice(raw) {
    const prior=raw.id?prices.find(p=>p.id===raw.id):null;
    if(raw.id&&!prior)throw new Error('Услуга не найдена.');
    const price=Number(raw.price);
    if(!Number.isFinite(price)||price<0||price>10000000)throw new Error('Проверьте цену.');
    const saved={id:prior?.id||id('p'),name:notEmpty(raw.name,'Введите название услуги.',90),price:Math.round(price*100)/100};
    if(prior)Object.assign(prior,saved);else prices.push(saved);
    return saved;
  }
  const remove = (array,key) => {
    const i=array.findIndex(x=>x.id===key);
    if(i===-1)return false;
    array.splice(i,1);
    return true;
  };
  function deleteClient(key) {
    if(!remove(clients,key))return false;
    for(let i=tasks.length-1;i>=0;i--)if(tasks[i].client===key)tasks.splice(i,1);
    for(let i=serviceHistory.length-1;i>=0;i--)if(serviceHistory[i].client===key)serviceHistory.splice(i,1);
    return true;
  }
  function simulateSms(key,failed=false) {
    const t=taskById(key);
    if(!t?.client||!t.sms)throw new Error('У дела нет SMS-напоминания.');
    t.sms.result=failed?'error':'success';
    return t.sms.result;
  }
  function toggleTask(key) {
    const t=taskById(key);
    if(!t)return null;
    t.done=!t.done;
    return t;
  }
  return {today,clients,tasks,prices,templates,serviceHistory,localDate,dateObject,shift,monthShift,weekStart,clientById,taskById,serviceById,allTasks,queue,overdue,focus,saveClient,saveTask,saveService,savePrice,saveTemplate,smsPreview,smsSchedule,deleteTemplate:k=>remove(templates,k),deleteClient,simulateSms,deleteTask:k=>remove(tasks,k),deleteService:k=>remove(serviceHistory,k),deletePrice:k=>remove(prices,k),toggleTask};
}

(function demoUI(createDemoModel,icons) {
  "use strict";
  const main=document.querySelector('.demo-main'),screen=document.getElementById('demo-screen'),
    tabs=document.getElementById('demo-tabs'),dialog=document.getElementById('demo-dialog'),toast=document.getElementById('demo-toast');
  if(!main||!screen||!tabs||!dialog||!toast)return;
  let m=createDemoModel(),view='home',currentClient=null,selected=m.today,calendarMode='week',query='',pending=null,toastTimer=0,previousFocus=null;
  const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=(name,size='')=>`<svg class="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.dot}</svg>`;
  const initials=name=>String(name||'').trim().split(/\s+/).slice(0,2).map(p=>p.charAt(0).toUpperCase()).join('');
  const avatar=c=>`<span class="avatar ${h(c?.color||'blue')}" aria-hidden="true">${h(initials(c?.name)||'?')}</span>`;
  const dateText=(value,options={day:'numeric',month:'long'})=>new Intl.DateTimeFormat('ru-RU',options).format(m.dateObject(value));
  const dayName=value=>value===m.today?'Сегодня':value===m.shift(m.today,1)?'Завтра':dateText(value);
  const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2}).format(n);
  const statuses={paid:'Оплачено',pending:'Ожидает оплаты',cancelled:'Отменено'};
  const button=(label,action,id='',cls='d-secondary',name=label,svg='')=>`<button type="button" class="${cls}" data-action="${action}"${id?` data-id="${h(id)}"`:''} aria-label="${h(name)}">${svg?icon(svg):''}<span>${h(label)}</span></button>`;
  const iconButton=(name,action,svg,id='',className='d-icon')=>`<button type="button" class="${className}" data-action="${action}"${id?` data-id="${h(id)}"`:''} aria-label="${h(name)}" title="${h(name)}">${icon(svg)}</button>`;
  const heading=(title,subtitle='',action='',name='',back='')=>`<header class="d-heading">${back?iconButton('Назад',back,'arrow','','d-back'):''}<div><h2 tabindex="-1">${h(title)}</h2>${subtitle?`<p>${h(subtitle)}</p>`:''}</div>${action?iconButton(name,action,'plus','','d-plus'):''}</header>`;
  const sectionTitle=(title,action='',label='')=>`<div class="d-section-heading"><h3>${h(title)}</h3>${action?button(label,action,'','d-text',label,'arrow'):''}</div>`;
  const empty=(text,action='',label='')=>`<div class="d-empty"><p>${h(text)}</p>${action?button(label,action,'','d-secondary'):''}</div>`;
  function notify(text){toast.textContent=text;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),2800);}
  function go(next,options={}) {
    view=next;
    if(options.client!==undefined)currentClient=options.client;
    if(options.date!==undefined)selected=options.date;
    if(next==='people')query='';
    render();
  }
  function taskRow(t,showDate=false) {
    const c=m.clientById(t.client);
    const who=c?.name||'Для себя';
    return `<button type="button" class="d-task-row ${t.done?'is-done':''}" data-action="task-detail" data-id="${h(t.id)}" aria-label="${h(t.title+' · '+who+' · '+dayName(t.date)+' '+t.time+(t.done?' · выполнено':''))}">
      <span class="d-task-time">${h(t.time)}${showDate&&t.date!==m.today?`<small>${h(dayName(t.date))}</small>`:''}</span>
      <i class="d-timeline-dot" aria-hidden="true"></i>
      <span class="d-task-copy"><strong>${h(t.title)}${t.done?' ✓':''}</strong><span>${c?avatar(c):icon('person')}${h(who)}</span></span>
    </button>`;
  }
  function taskList(rows,compact=false,showDate=false) {
    return rows.length?`<div class="d-task-list ${compact?'d-window':''}">${rows.map(t=>taskRow(t,showDate)).join('')}</div>`:empty('Нет дел на выбранную дату.');
  }
  function home() {
    const focus=m.focus(),late=m.overdue(),lateIds=new Set(late.map(t=>t.id));
    const upcoming=m.queue().filter(t=>t.id!==focus?.id&&!lateIds.has(t.id));
    const c=focus&&m.clientById(focus.client);
    return heading('Сегодня',dateText(m.today,{weekday:'long',day:'numeric',month:'long'}),'task-add','Добавить дело')+
      (focus?`<div class="d-focus">
        <button type="button" class="d-focus-body" data-action="task-detail" data-id="${h(focus.id)}" aria-label="${h('Открыть дело '+focus.title)}">
          <span class="d-focus-top">${icon('clock')} Ближайшее дело <span aria-hidden="true">↗</span></span>
          <strong class="d-focus-time">${h(focus.time)}</strong>
          ${focus.date!==m.today?`<span class="d-focus-date">${h(dayName(focus.date))}</span>`:''}
          <span class="d-focus-title">${h(focus.title)}</span><span class="d-focus-client">${h(c?.name||'Для себя')}</span>
        </button>
        <div class="d-focus-actions">${button('Готово','task-done',focus.id,'d-focus-done','Отметить ближайшее дело выполненным','check')}${button('Перенести','task-edit',focus.id,'d-focus-move','Перенести ближайшее дело','clock')}</div></div>`:empty('Нет запланированных дел.','task-add','Добавить дело'))+
      (late.length?`<button type="button" class="d-overdue" data-action="overdue"><span>${icon('clock')} Просрочено · ${late.length}</span>${icon('arrow')}</button>`:'')+
      sectionTitle('Дальше по плану','calendar','Все дела')+
      (upcoming.length?taskList(upcoming,true,true):empty('Следующих дел пока нет.','task-add','Добавить дело'))+
      `<div class="d-summary">
        <button type="button" data-action="calendar"><b>${m.queue().filter(t=>t.date===m.today).length}</b><span>Сегодня</span></button>
        <button type="button" data-action="people"><b>${m.clients.length}</b><span>Люди</span></button>
        <button type="button" data-action="birthdays"><b>${m.clientById('c3')?1:0}</b><span>Дни рождения</span></button>
      </div>`;
  }
  function peopleList() {
    const term=query.trim().toLocaleLowerCase('ru-RU');
    const rows=m.clients.filter(c=>[c.name,c.phone,c.tag,c.note].some(v=>String(v||'').toLocaleLowerCase('ru-RU').includes(term)));
    return rows.length?`<div class="d-people-list">${rows.map(c=>`<button type="button" class="d-person" data-action="client" data-id="${h(c.id)}">${avatar(c)}<span><strong>${h(c.name)}</strong>${c.tag?`<small>${h(c.tag)}</small>`:''}</span>${icon('arrow')}</button>`).join('')}</div>`:empty(term?'Никого не найдено.':'Добавьте первого клиента.','client-add','Добавить клиента');
  }
  function people() {
    return heading('Люди',m.clients.length+' в списке','client-add','Добавить клиента')+`<label class="d-search"><span class="sr-only">Поиск клиента</span>${icon('person')}<input type="search" id="demo-search" placeholder="Поиск по имени и тегу" value="${h(query)}"></label><div id="demo-people-list">${peopleList()}</div>`;
  }
  function serviceRow(s) {
    const cls=s.status==='paid'?'paid-state':s.status==='pending'?'waiting-state':'d-neutral-status';
    return `<button type="button" class="d-service-row" data-action="service-edit" data-id="${h(s.id)}"><span class="d-service-date">${h(dateText(s.date))}</span><span class="d-service-main"><strong>${h(s.name)}</strong><b>${h(money(s.price*s.quantity))}</b></span><span class="${cls}">${icon(s.status==='paid'?'check':s.status==='pending'?'clock':'close')}${h(statuses[s.status])}</span></button>`;
  }
  function clientView() {
    const c=m.clientById(currentClient);
    if(!c){view='people';return people();}
    const work=m.serviceHistory.filter(s=>s.client===c.id).slice().sort((a,b)=>b.date.localeCompare(a.date));
    const workTasks=m.allTasks().filter(t=>t.client===c.id&&!t.done);
    return heading('Карточка клиента','', '', '', 'people')+
      `<div class="d-profile">${avatar(c)}<div><h3>${h(c.name)}</h3>${c.tag?`<span class="d-chip">${h(c.tag)}</span>`:''}${c.phone?`<span class="d-phone-number">${h(c.phone)}</span>`:''}</div>${button('Изменить','client-edit',c.id,'d-text','Редактировать клиента')}</div>
      <div class="d-panel"><small>Заметка</small><p>${h(c.note||'Заметки пока нет.')}</p></div>
      <div class="d-action-row">${button('Добавить дело','task-for-client',c.id,'d-primary','Добавить дело для клиента','plus')}${button('Услуга','service-add',c.id,'d-secondary','Добавить выполненную услугу','plus')}</div>`+
      sectionTitle('Дела')+(workTasks.length?taskList(workTasks,true,true):empty('Нет запланированных дел.'))+
      sectionTitle('История услуг')+(work.length?`<div class="d-service-list">${work.map(serviceRow).join('')}</div>`:empty('История услуг пока пуста.'))+
      button('Удалить клиента','delete-client',c.id,'d-danger','Удалить клиента');
  }
  function countDay(date){return m.tasks.filter(t=>t.date===date&&!t.done).length;}
  function calCell(day,label,extra=''){
    const count=countDay(day);
    return `<button type="button" class="d-day ${selected===day?'chosen':''} ${day===m.today?'is-today':''} ${extra}" data-action="select-day" data-id="${h(day)}" aria-pressed="${selected===day}" aria-label="${h(dateText(day,{day:'numeric',month:'long',year:'numeric'})+(count?' · дел: '+count:''))}"><span>${h(label)}</span>${count?'<i aria-hidden="true"></i>':'<i class="no-dot" aria-hidden="true"></i>'}</button>`;
  }
  function calendarView(){
    const month=m.dateObject(selected).getMonth();
    const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
    const labels={day:'День',week:'Неделя',month:'Месяц'};
    let caption,grid='';
    if(calendarMode==='month'){
      const d=m.dateObject(selected);d.setDate(1);
      const first=m.weekStart(m.localDate(d));caption=dateText(selected,{month:'long',year:'numeric'});
      grid=`<div class="d-calendar-grid d-month">${weekdays.map(x=>`<small>${x}</small>`).join('')}${Array.from({length:42},(_,i)=>{const a=m.shift(first,i);return calCell(a,String(m.dateObject(a).getDate()),m.dateObject(a).getMonth()===month?'':'out-month');}).join('')}</div>`;
    }else if(calendarMode==='week'){
      const first=m.weekStart(selected),last=m.shift(first,6);caption=dateText(first,{day:'numeric',month:'short'})+' – '+dateText(last,{day:'numeric',month:'short'});
      grid=`<div class="d-calendar-grid">${weekdays.map(x=>`<small>${x}</small>`).join('')}${Array.from({length:7},(_,i)=>{const a=m.shift(first,i);return calCell(a,String(m.dateObject(a).getDate()));}).join('')}</div>`;
    }else caption=dateText(selected,{day:'numeric',month:'long',year:'numeric'});
    const rows=m.allTasks().filter(t=>t.date===selected);
    return heading('Дела','Календарь','task-date-add','Добавить дело')+
      `<div class="d-segment" aria-label="Вид календаря">${Object.entries(labels).map(([v,label])=>`<button type="button" data-action="calendar-mode" data-id="${v}" aria-pressed="${calendarMode===v}" class="${calendarMode===v?'active':''}">${label}</button>`).join('')}</div>
      <div class="d-calendar">
       <div class="d-calendar-heading">${iconButton('Предыдущий период','prior-period','arrow','','d-prev')}<strong>${h(caption)}</strong>${iconButton('Следующий период','next-period','arrow','','d-next')}</div>
       ${grid}<div class="d-calendar-bottom">${button('Сегодня','today','','d-text')}</div></div>
      <div class="d-section-heading"><h3>${h(dayName(selected))}</h3><span>${rows.length} ${rows.length===1?'дело':rows.length>=2&&rows.length<=4?'дела':'дел'}</span></div>`+
      taskList(rows,true,false);
  }
  function overdueView(){return heading('Просрочено','', '', '', 'home')+taskList(m.overdue(),true,true);}
  function birthdays(){const c=m.clientById('c3');return heading('Дни рождения','Ближайшие даты','','','home')+(c?`<div class="d-panel"><button type="button" class="d-person" data-action="client" data-id="${h(c.id)}">${avatar(c)}<span><strong>${h(c.name)}</strong><small>${h(dateText(m.shift(m.today,3)))}</small></span>${icon('arrow')}</button></div>`:empty('Нет ближайших дат.'));}
  function settings(){
    const theme=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';
    return heading('Настройки','')+
      `<div class="d-settings-group"><h3>Оформление</h3><div class="d-segment">${['light','dark'].map(x=>`<button type="button" data-action="theme" data-id="${x}" class="${theme===x?'active':''}" aria-pressed="${theme===x}">${x==='light'?'Светлая':'Тёмная'}</button>`).join('')}</div></div>
      <button type="button" class="d-settings-row" data-action="templates">${icon('file')}<span><strong>Шаблоны SMS</strong><small>Готовые тексты напоминаний</small></span>${icon('arrow')}</button>
      <button type="button" class="d-settings-row" data-action="prices">${icon('wallet')}<span><strong>Услуги и цены</strong><small>Справочник услуг</small></span>${icon('arrow')}</button>
      <button type="button" class="d-settings-row" data-action="reset">${icon('repeat')}<span><strong>Сбросить демо</strong><small>Восстановить пример данных</small></span>${icon('arrow')}</button>`;
  }
  function prices(){
    return heading('Услуги и цены','Справочник','price-add','Добавить услугу','settings')+
      `<div class="d-service-list">${m.prices.map(p=>`<button type="button" class="d-price-row" data-action="price-edit" data-id="${h(p.id)}"><strong>${h(p.name)}</strong><b>${h(money(p.price))}</b>${icon('arrow')}</button>`).join('')}</div>`+
      (m.prices.length?'':empty('Добавьте услугу в справочник.','price-add','Добавить услугу'));
  }
  function templateList(){
    return heading('Шаблоны SMS','Готовые тексты','template-add','Добавить шаблон','settings')+
      (m.templates.length?`<div class="d-service-list">${m.templates.map(t=>`<button type="button" class="d-service-row" data-action="template-edit" data-id="${h(t.id)}"><span class="d-service-main"><strong>${h(t.name)}</strong>${icon('arrow')}</span><span class="d-template-text">${h(t.text)}</span></button>`).join('')}</div>`:empty('Добавьте свой первый шаблон.','template-add','Добавить шаблон'));
  }
  function templateForm(t){
    openDialog(t?'Изменить шаблон':'Новый шаблон',formMarkup('template',t?.id,
      field('Название шаблона','name',t?.name||'',{required:true,maxlength:80})+
      memo('Текст SMS','text',t?.text||'')+
      '<p class="d-demo-note">Подстановки: {имя}, {дата}, {время}, {дело}. При выборе шаблона текст можно изменить.</p>',
      'Сохранить',t?button('Удалить шаблон','delete-template',t.id,'d-danger'):''));
  }
  function render(){
    const screens={home,people,client:clientView,calendar:calendarView,settings,prices,templates:templateList,overdue:overdueView,birthdays};
    screen.innerHTML=(screens[view]||home)();
    screen.scrollTop=0;
    const active=['client'].includes(view)?'people':['overdue','birthdays'].includes(view)?'home':['prices','templates'].includes(view)?'settings':view;
    tabs.innerHTML=[['home','home','Главная'],['people','person','Люди'],['calendar','calendar','Дела'],['settings','settings','Настройки']].map(([route,svg,label])=>`<button type="button" data-action="${route}" class="${route===active?'active':''}"${route===active?' aria-current="page"':''}>${icon(svg)}<span>${label}</span></button>`).join('');
  }
  const field=(label,name,value='',options={})=>`<label class="d-field"><span>${h(label)}</span><input name="${name}" type="${options.type||'text'}" value="${h(value)}" ${options.required?'required':''}${options.maxlength?' maxlength="'+options.maxlength+'"':''}${options.min!==undefined?' min="'+h(options.min)+'"':''}${options.max!==undefined?' max="'+h(options.max)+'"':''}${options.step?' step="'+h(options.step)+'"':''}${options.placeholder?' placeholder="'+h(options.placeholder)+'"':''}></label>`;
  const memo=(label,name,value='')=>`<label class="d-field"><span>${h(label)}</span><textarea name="${name}" rows="3" maxlength="240" placeholder="Необязательно">${h(value)}</textarea></label>`;
  const selector=(label,name,options,selectedValue,required=true)=>`<label class="d-field"><span>${h(label)}</span><select name="${name}" ${required?'required':''}>${options.map(([value,desc])=>`<option value="${h(value)}"${value===selectedValue?' selected':''}>${h(desc)}</option>`).join('')}</select></label>`;
  function openDialog(title,content){
    if(!dialog.open){previousFocus=document.activeElement;}
    dialog.innerHTML=`<div class="d-dialog-inner"><header><h2 id="demo-dialog-title">${h(title)}</h2>${iconButton('Закрыть','close','close')}</header>${content}</div>`;
    if(!dialog.open)dialog.showModal();
    const target=dialog.querySelector('input:not([type="hidden"]),select,textarea,button:not([data-action="close"])');
    if(target)target.focus();
  }
  function closeDialog(){
    if(dialog.open)dialog.close();
    if(previousFocus?.isConnected)previousFocus.focus();
    pending=null;
  }
  function formMarkup(kind,id,fields,label='Сохранить',extra=''){
    return `<form class="d-form" data-form="${kind}" data-id="${h(id||'')}">${fields}<p class="d-form-error" role="alert"></p><div class="d-form-actions"><button type="submit" class="d-primary">${h(label)}</button>${button('Отмена','close','','d-secondary')}</div>${extra}</form>`;
  }
  function clientForm(c){
    openDialog(c?'Изменить клиента':'Новый клиент',formMarkup('client',c?.id,
      field('Имя клиента','name',c?.name||'',{required:true,maxlength:80,placeholder:'Анна Петрова'})+
      field('Телефон (необязательно)','phone',c?.phone||'',{maxlength:35,placeholder:'Укажите демонстрационный номер'})+
      field('Тег (необязательно)','tag',c?.tag||'',{maxlength:35})+
      memo('Заметка','note',c?.note||''),c?'Сохранить':'Добавить'));
  }
  function syncTaskFields(form){
    if(!form||form.dataset.form!=='task')return;
    const client=form.elements.namedItem('scope').value==='client';
    const clientBlock=form.querySelector('.d-client-fields'),smsBlock=form.querySelector('.d-sms-fields');
    clientBlock.hidden=!client;
    clientBlock.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=!client;});
    const enabled=client&&form.elements.namedItem('smsMode').value!=='off';
    smsBlock.hidden=!enabled;
    smsBlock.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=!enabled;});
    syncSmsInterval(form);
    updateSmsPreview(form);
  }
  function syncSmsInterval(form){
    if(!form||form.dataset.form!=='task')return;
    const f=form.elements,custom=form.querySelector('.d-sms-custom');
    const shown=!f.namedItem('smsInterval').disabled&&f.namedItem('smsInterval').value==='custom';
    custom.hidden=!shown;
    custom.querySelectorAll('input,select').forEach(el=>{el.disabled=!shown;});
  }
  function updateSmsPreview(form){
    if(!form||form.dataset.form!=='task')return;
    const out=form.querySelector('.d-sms-rendered');
    const f=form.elements;
    if(out)out.textContent=m.smsPreview(f.namedItem('smsText').value,{client:f.namedItem('client').value,title:f.namedItem('title').value,date:f.namedItem('date').value,time:f.namedItem('time').value});
    const when=form.querySelector('.d-sms-schedule');
    if(when&&!f.namedItem('smsInterval').disabled){
      const interval=f.namedItem('smsInterval').value,amount=interval==='custom'?f.namedItem('smsAmount').value:interval,unit=interval==='custom'?f.namedItem('smsUnit').value:'minutes';
      try{const s=m.smsSchedule(f.namedItem('date').value,f.namedItem('time').value,amount,unit);when.textContent='SMS: '+dayName(s.date)+' в '+s.time;when.classList.remove('invalid');}
      catch(e){when.textContent=e.message;when.classList.add('invalid');}
    }
  }
  function taskForm(t,presetClient='',date=m.today){
    const opts=[['','Выберите клиента'],...m.clients.map(c=>[c.id,c.name])];const cid=t?.client||presetClient||'';
    const scope=t?(t.client?'client':'personal'):(presetClient?'client':'personal');
    const sms=t?.sms;
    openDialog(t?'Изменить дело':'Новое дело',formMarkup('task',t?.id,
      selector('Для кого','scope',[['personal','Для себя'],['client','Для клиента']],scope)+
      field('Что нужно сделать','title',t?.title||'',{required:true,maxlength:100,placeholder:'Например, купить материалы'})+
      `<div class="d-two">${field('Дата','date',t?.date||date,{type:'date',required:true})}${field('Время','time',t?.time||'14:30',{type:'time',required:true})}</div>`+
      '<div class="d-client-fields">'+selector('Клиент','client',opts,cid)+
      selector('SMS-напоминание клиенту','smsMode',[['off','Не напоминать'],['manual','Отправить вручную'],['auto','Автоматически по времени']],sms?.mode||'off')+
      '<div class="d-sms-fields"><p class="d-demo-note">Имитация SMS следующего обновления.</p>'+
      selector('Напомнить за','smsInterval',[['60','1 час'],['1440','24 часа'],['2160','36 часов'],['custom','Свой интервал']],sms?.interval||'60')+
      `<div class="d-two d-sms-custom">${field('Количество','smsAmount',sms?.interval==='custom'?sms.amount:1,{type:'number',required:true,min:1,step:1})}${selector('Единицы','smsUnit',[['hours','Часов'],['minutes','Минут']],sms?.interval==='custom'?sms.unit:'hours')}</div>`+
      '<p class="d-sms-schedule" aria-live="polite"></p>'+
      selector('Шаблон SMS','smsTemplate',[['','Выберите шаблон или напишите свой'],...m.templates.map(t=>[t.id,t.name])],'',false)+
      memo('Текст SMS','smsText',sms?.text||'Здравствуйте! Напоминаю о нашей встрече.')+'<p class="d-demo-note">Подстановки: {имя}, {дата}, {время}, {дело}.</p><div class="d-sms-render-box"><small>Предпросмотр SMS</small><p class="d-sms-rendered" aria-live="polite"></p></div><p class="d-demo-note">Управление шаблонами: Настройки → Шаблоны SMS.</p></div></div>'+
      memo('Заметка','note',t?.note||''),t?'Сохранить':'Добавить'));
    syncTaskFields(dialog.querySelector('form'));
  }
  function taskDetail(t){
    if(!t)return;
    const c=m.clientById(t.client),sms=t.sms;
    const smsDetails=c&&sms?`<div class="d-panel d-sms-preview"><h3>SMS-напоминание</h3><small>${sms.mode==='auto'?'Автоматически':'Вручную'} · ${h(dayName(sms.date))} · ${h(sms.time)}</small><p>${h(m.smsPreview(sms.text,t))}</p><p class="d-demo-note">${sms.result==='success'?'Имитация: отправка успешна.':sms.result==='error'?'Имитация: ошибка отправки.':'Ожидает демонстрационной отправки.'}</p><div class="d-action-row">${button('Проверить отправку','sms-test',t.id,'d-secondary')}${button('Проверить ошибку','sms-error',t.id,'d-secondary')}</div></div>`:'';
    openDialog('Дело',`<div class="d-detail-time">${h(dayName(t.date))} · ${h(t.time)}</div><h3 class="d-detail-title">${h(t.title)}</h3><div class="d-detail-person">${c?avatar(c):icon('person')}<strong>${h(c?.name||'Для себя')}</strong></div>${t.note?`<p class="d-detail-note">${h(t.note)}</p>`:''}${smsDetails}<div class="d-detail-actions">${button(t.done?'Вернуть в дела':'Готово','task-done',t.id,'d-primary',t.done?'Вернуть дело в список':'Отметить дело выполненным','check')}${button('Изменить','task-edit',t.id,'d-secondary')}${button('Удалить','delete-task',t.id,'d-danger')}</div>`);
  }
  function serviceForm(s,clientId){
    const c=m.clientById(clientId);if(!c)return;
    const names=[['','Выберите из справочника'],...m.prices.map(p=>[p.id,p.name+' · '+money(p.price)])];
    openDialog(s?'Изменить услугу':'Выполненная услуга',formMarkup('service',s?.id,
      `<input type="hidden" name="client" value="${h(c.id)}">`+selector('Услуга из справочника','presetService',names,'',false)+
      field('Название услуги','name',s?.name||'',{required:true,maxlength:90})+
      field('Дата выполнения','date',s?.date||m.today,{type:'date',required:true,max:m.today})+
      `<div class="d-two">${field('Цена, ₽','price',s?.price??0,{type:'number',required:true,min:0,max:10000000,step:'0.01'})}${field('Количество','quantity',s?.quantity??1,{type:'number',required:true,min:1,max:999,step:1})}</div>`+
      selector('Состояние оплаты','status',Object.entries(statuses),s?.status||'paid'),
      'Сохранить',s?button('Удалить услугу','delete-service',s.id,'d-danger'):''));
  }
  function priceForm(p){
    openDialog(p?'Изменить услугу':'Новая услуга',formMarkup('price',p?.id,
      field('Название','name',p?.name||'',{required:true,maxlength:90})+field('Цена, ₽','price',p?.price??0,{type:'number',required:true,min:0,max:10000000,step:'0.01'}),
      'Сохранить',p&&!m.serviceHistory.some(s=>s.name===p.name)?button('Удалить из справочника','delete-price',p.id,'d-danger'):''));
  }
  function deleteDialog(kind,id){
    let what='это дело',extra='';
    if(kind==='client'){const c=m.clientById(id);if(!c)return;what='клиента «'+c.name+'»';extra=' Его дела и история услуг тоже будут удалены из демо.';}
    if(kind==='service')what='эту услугу';
    if(kind==='price')what='эту услугу из справочника';
    if(kind==='template')what='этот шаблон SMS';
    pending={kind,id};
    openDialog('Удалить?',`<p class="d-detail-note">Удалить ${h(what)}?${h(extra)}</p><div class="d-detail-actions">${button('Удалить','confirm-delete','','d-danger')}${button('Отмена','close','','d-secondary')}</div>`);
  }
  function period(direction){
    selected=calendarMode==='month'?m.monthShift(selected,direction):m.shift(selected,direction*(calendarMode==='week'?7:1));render();
  }
  function reset(){
    m=createDemoModel();view='home';currentClient=null;selected=m.today;calendarMode='week';query='';closeDialog();render();notify('Демонстрационные данные восстановлены.');
  }
  main.addEventListener('click',event=>{
    const b=event.target.closest('button[data-action]');
    if(!b||!main.contains(b))return;
    const action=b.dataset.action,id=b.dataset.id;
    switch(action){
      case 'home':case 'people':case 'calendar':case 'settings':case 'prices':case 'templates':case 'overdue':case 'birthdays':go(action);break;
      case 'client':go('client',{client:id});break;
      case 'client-add':clientForm();break;
      case 'client-edit':clientForm(m.clientById(id));break;
      case 'task-add':taskForm();break;
      case 'task-date-add':taskForm(null,'',selected);break;
      case 'task-for-client':taskForm(null,id);break;
      case 'task-edit':taskForm(m.taskById(id));break;
      case 'task-detail':taskDetail(m.taskById(id));break;
      case 'sms-test':case 'sms-error':m.simulateSms(id,action==='sms-error');taskDetail(m.taskById(id));notify('SMS не отправлено: показан результат имитации.');break;
      case 'task-done':{const t=m.toggleTask(id);closeDialog();render();if(t)notify(t.done?'Дело выполнено.':'Дело возвращено в план.');break;}
      case 'delete-client':deleteDialog('client',id);break;
      case 'delete-task':deleteDialog('task',id);break;
      case 'delete-service':deleteDialog('service',id);break;
      case 'delete-price':deleteDialog('price',id);break;
      case 'delete-template':deleteDialog('template',id);break;
      case 'confirm-delete':{
        if(!pending)break;
        const {kind,id:key}=pending;
        if(kind==='client'){m.deleteClient(key);view='people';currentClient=null;query='';}
        if(kind==='task')m.deleteTask(key);
        if(kind==='service')m.deleteService(key);
        if(kind==='price')m.deletePrice(key);
        if(kind==='template')m.deleteTemplate(key);
        closeDialog();render();notify('Удалено из демо.');break;
      }
      case 'calendar-mode':calendarMode=id;render();break;
      case 'select-day':selected=id;render();break;
      case 'prior-period':period(-1);break;
      case 'next-period':period(1);break;
      case 'today':selected=m.today;render();break;
      case 'service-add':serviceForm(null,id);break;
      case 'service-edit':{const s=m.serviceById(id);if(s)serviceForm(s,s.client);break;}
      case 'template-add':templateForm();break;
      case 'template-edit':templateForm(m.templates.find(t=>t.id===id));break;
      case 'price-add':priceForm();break;
      case 'price-edit':priceForm(m.prices.find(p=>p.id===id));break;
      case 'theme':{if(typeof syncTheme==='function')syncTheme(id,true);render();break;}
      case 'reset':reset();break;
      case 'close':closeDialog();break;
    }
  });
  main.addEventListener('input',event=>{
    if(event.target.form?.dataset.form==='task')updateSmsPreview(event.target.form);
    if(event.target.id==='demo-search'){
      query=event.target.value;const list=document.getElementById('demo-people-list');if(list)list.innerHTML=peopleList();
    }
  });
  dialog.addEventListener('change',event=>{
    if(['scope','smsMode'].includes(event.target.name))syncTaskFields(event.target.form);
    if(event.target.name==='smsInterval')syncSmsInterval(event.target.form);
    if(event.target.name==='smsTemplate'&&event.target.value){const t=m.templates.find(x=>x.id===event.target.value);if(t){event.target.form.elements.namedItem('smsText').value=t.text;updateSmsPreview(event.target.form);}}
    if(event.target.form?.dataset.form==='task')updateSmsPreview(event.target.form);
    if(event.target.name==='presetService'&&event.target.value){
      const p=m.prices.find(x=>x.id===event.target.value);
      if(!p)return;
      const f=event.target.form;f.elements.namedItem('name').value=p.name;f.elements.namedItem('price').value=p.price;
    }
  });
  dialog.addEventListener('submit',event=>{
    const form=event.target;
    if(!form.matches('.d-form'))return;
    event.preventDefault();
    const raw=Object.fromEntries(new FormData(form));if(form.dataset.id)raw.id=form.dataset.id;
    try{
      if(form.dataset.form==='client'){const c=m.saveClient(raw);closeDialog();go('client',{client:c.id});notify('Клиент сохранён.');}
      if(form.dataset.form==='task'){const t=m.saveTask(raw);closeDialog();if(view==='calendar')selected=t.date;render();notify('Дело сохранено.');}
      if(form.dataset.form==='service'){m.saveService(raw);closeDialog();render();notify('Услуга сохранена.');}
      if(form.dataset.form==='template'){m.saveTemplate(raw);closeDialog();render();notify('Шаблон сохранён.');}
      if(form.dataset.form==='price'){m.savePrice(raw);closeDialog();render();notify('Цена сохранена.');}
    }catch(error){form.querySelector('.d-form-error').textContent=error.message||'Проверьте данные.';}
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)closeDialog();});
  dialog.addEventListener('close',()=>{pending=null;});
  document.querySelector('.theme-button')?.addEventListener('click',()=>{if(view==='settings')render();});
  render();
})(createDemoModel,{"clock":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>","person":"<circle cx=\"12\" cy=\"8\" r=\"3.3\"/><path d=\"M5 20v-1.6a7 7 0 0 1 14 0V20\"/>","calendar":"<rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"15\" rx=\"3\"/><path d=\"M7.5 3.5v4m9-4v4M3.5 11h17\"/>","home":"<path d=\"m3.5 10 8.5-7 8.5 7v9.5h-6v-6h-5v6h-6z\"/>","settings":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2.8v3m0 12.4v3M2.8 12h3m12.4 0h3M5.5 5.5l2.2 2.2m8.6 8.6 2.2 2.2m0-13-2.2 2.2m-8.6 8.6-2.2 2.2\"/>","plus":"<path d=\"M12 5v14M5 12h14\"/>","check":"<path d=\"m5 12 4 4 10-10\"/>","arrow":"<path d=\"M5 12h14m-5-5 5 5-5 5\"/>","download":"<path d=\"M12 3.5v12m-5-5 5 5 5-5M4 20h16\"/>","menu":"<path d=\"M5 7h14M5 12h14M5 17h14\"/>","close":"<path d=\"m6 6 12 12M18 6 6 18\"/>","lock":"<rect x=\"4.5\" y=\"10\" width=\"15\" height=\"11\" rx=\"3\"/><path d=\"M8 10V7a4 4 0 1 1 8 0v3m-4 4v3\"/>","phone":"<path d=\"M7 3.5 4 5c0 8 7 15 15 15l1.5-3-4.5-3-2.5 2a13 13 0 0 1-5.5-5.5L10 8z\"/>","file":"<path d=\"M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1.5ZM14 3.5V8h4M8 12h8m-8 4h6\"/>","wallet":"<rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"15\" rx=\"3\"/><path d=\"M4 8.5h16M15 13h5v4h-5a2 2 0 0 1 0-4z\"/>","repeat":"<path d=\"M19 9a7 7 0 0 0-12-3L4 9m0 0V4m0 5h5m-4 6a7 7 0 0 0 12 3l3-3m0 0v5m0-5h-5\"/>","theme":"<path d=\"M12 3a9 9 0 1 0 9 9c-6 2-11-3-9-9Z\"/>","shield":"<path d=\"M12 3 4 6v6a10 10 0 0 0 8 9 10 10 0 0 0 8-9V6ZM8.5 12l2.5 2.5L16 9\"/>","dot":"<circle cx=\"12\" cy=\"12\" r=\"3\"/>","tag":"<path d=\"M3.5 5A1.5 1.5 0 0 1 5 3.5h6l9 9-7.5 7.5-9-9V5Z\"/><circle cx=\"8\" cy=\"8\" r=\"1\"/>"});
