import { useEffect, useMemo, useState } from "react";
import "./App.css";

const DEFAULT_SERVICES = [
  { id: 1, name: "DEGRADÊ/NAVALHADO", description: "Corte degradê com acabamento na navalha.", price: 25, duration: 45, image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=700" },
  { id: 2, name: "TESOURA", description: "Corte realizado com tesoura.", price: 25, duration: 45, image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700" },
  { id: 3, name: "MÁQUINA E TESOURA", description: "Corte combinando máquina e tesoura.", price: 20, duration: 45, image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700" },
  { id: 4, name: "MÁQUINA 1 PENTE", description: "Corte uniforme com um pente.", price: 15, duration: 30, image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=700" },
  { id: 5, name: "BARBA", description: "Modelagem e acabamento da barba.", price: 25, duration: 30, image: "https://images.unsplash.com/photo-1621607512214-68297480165e?w=700" },
  { id: 6, name: "LUZES", description: "Iluminação e transformação dos fios.", price: 50, duration: 90, image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=700" },
  { id: 7, name: "PLATINADO", description: "Descoloração e tonalização platinada.", price: 100, duration: 120, image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=700" },
  { id: 8, name: "CANTINHOS", description: "Acabamento e alinhamento dos contornos.", price: 5, duration: 15, image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=700" },
  { id: 9, name: "CORTE E BARBA", description: "Corte completo com barba.", price: 45, duration: 60, image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=700" },
  { id: 10, name: "CORTE E LUZES", description: "Corte completo com aplicação de luzes.", price: 65, duration: 105, image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=700" },
  { id: 11, name: "POMADA", description: "Finalização com pomada modeladora.", price: 20, duration: 5, image: "https://images.unsplash.com/photo-1621607512214-68297480165e?w=700" },
];

const STORAGE = { appointments: "allan-barber-appointments-v2", slots: "allan-barber-availability-v2" };
const LOCAL_ADMIN_EMAIL = "allan@local.test";
const LOCAL_ADMIN_PASSWORD = "allan123";
const readStorage = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
const dateKey = (date) => { const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0"); return y+"-"+m+"-"+d; };
const dateLabel = (value) => { const [y,m,d]=value.split("-").map(Number); return new Date(y,m-1,d).toLocaleDateString("pt-BR"); };
const toMinutes = (time) => { const [h,m]=time.split(":").map(Number); return h*60+m; };
const isSlotInFuture = (slot) => {
  const now = new Date(), currentDate = dateKey(now);
  return slot.date > currentDate || (slot.date === currentDate && toMinutes(slot.time) > now.getHours()*60 + now.getMinutes());
};
const hasConflict = (slot,service,appointments) => {
 const start=toMinutes(slot.time),end=start+Number(service.duration||0);
 return appointments.some(a=>{if(a.dateISO!==slot.date||a.status==="Cancelado")return false;const as=toMinutes(a.time),ae=as+Number(a.duration||0);return start<ae&&end>as;});
};

const money = (value) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("allan-barber-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  const [services, setServices] = useState(() => readStorage("allan-barber-services-v3", DEFAULT_SERVICES));
  const [slots, setSlots] = useState(() => readStorage(STORAGE.slots, []));
  const [slotDate, setSlotDate] = useState(() => dateKey(new Date(Date.now()+86400000)));
  const [slotTime, setSlotTime] = useState("09:00");
  const [loginError, setLoginError] = useState("");

  const [serviceEditorOpen, setServiceEditorOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceForm, setServiceForm] = useState({ name: "", description: "", price: "", duration: "", image: "" });
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const [booking, setBooking] = useState(null);
  const [adminOpen, setAdminOpen] = useState(() => new URLSearchParams(window.location.search).get("painel") === "1");
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupResults, setLookupResults] = useState(null);

  const [appointments, setAppointments] = useState(() => readStorage(STORAGE.appointments, []));

  useEffect(() => {
    try {
      localStorage.setItem("allan-barber-theme", theme);
    } catch {
      // O aplicativo continua funcionando mesmo sem armazenamento local.
    }
  }, [theme]);

  useEffect(() => { try { localStorage.setItem("allan-barber-services-v3", JSON.stringify(services)); } catch {} }, [services]);
  useEffect(() => { try { localStorage.setItem(STORAGE.appointments, JSON.stringify(appointments)); } catch {} }, [appointments]);
  useEffect(() => { try { localStorage.setItem(STORAGE.slots, JSON.stringify(slots)); } catch {} }, [slots]);

  const dates = useMemo(() => {
    const result = [];

    for (let i=0;i<14;i++) {
      const date=new Date();date.setHours(0,0,0,0);date.setDate(date.getDate()+i);
      result.push({key:dateKey(date),day:date.toLocaleDateString("pt-BR",{weekday:"short"}).replace(".",""),number:date.getDate(),month:date.toLocaleDateString("pt-BR",{month:"short"}).replace(".",""),full:date.toLocaleDateString("pt-BR")});
    }
    return result;
  }, []);

  const today=dateKey(new Date());
  useEffect(()=>{if(!selectedDate&&dates.length)setSelectedDate(dates[0].key);},[dates,selectedDate]);
  const selectedDaySlots=slots.filter(s=>s.active&&s.date===selectedDate&&isSlotInFuture(s)).sort((a,b)=>a.time.localeCompare(b.time));
  const availableTimes=selectedService?selectedDaySlots.filter(slot=>!hasConflict(slot,selectedService,appointments)):[];
  const completed=appointments.filter(a=>a.status==="Concluído");
  const revenue=completed.reduce((sum,a)=>sum+Number(a.price||0),0);
  const todayAppointments=appointments.filter(a=>a.dateISO===today&&a.status!=="Cancelado");
  const upcomingAppointments=appointments.filter(a=>a.status!=="Cancelado"&&a.dateISO>=today).sort((a,b)=>(a.dateISO+" "+a.time).localeCompare(b.dateISO+" "+b.time));

  function submitBooking(e) {
    e.preventDefault();

    const phone=customer.phone.replace(/\D/g,"");
    if(!selectedService||!selectedTime||customer.name.trim().length<2||phone.length<10)return;
    const chosenSlot=slots.find(s=>s.active&&s.date===selectedDate&&s.time===selectedTime);
    if(!chosenSlot||hasConflict(chosenSlot,selectedService,appointments)){window.alert("Esse horário não está mais disponível. Escolha outro.");setSelectedTime("");return;}
    const newBooking={id:"booking-"+Date.now(),name:customer.name.trim(),phone,serviceId:selectedService.id,service:selectedService.name,price:Number(selectedService.price),duration:Number(selectedService.duration),time:selectedTime,dateISO:selectedDate,date:dateLabel(selectedDate),status:"Confirmado",createdAt:new Date().toISOString()};
    setAppointments(prev=>[...prev,newBooking]);setBooking(newBooking);
  }

  function closeBooking() {
    setBooking(null);
    setSelectedService(null);
    setSelectedTime("");
    setCustomer({ name: "", phone: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function login(e) {
    e.preventDefault();

    if(email.trim().toLowerCase()===LOCAL_ADMIN_EMAIL&&password===LOCAL_ADMIN_PASSWORD){setLoggedIn(true);setLoginError("");setPassword("");}
    else setLoginError("E-mail ou senha incorretos. Utilize as credenciais locais exibidas abaixo.");
  }

  function openNewService() {
    setEditingServiceId(null);
    setServiceForm({
      name: "",
      description: "",
      price: "",
      duration: "",
      image: "",
    });
    setServiceEditorOpen(true);
  }

  function openEditService(service) {
    setEditingServiceId(service.id);

    setServiceForm({
      name: service.name,
      description: service.description || "",
      price: String(service.price),
      duration: String(service.duration),
      image: service.image || "",
    });

    setServiceEditorOpen(true);
  }

  function saveService(e) {
    e.preventDefault();

    const name = serviceForm.name.trim();
    const price = Number(serviceForm.price);
    const duration = Number(serviceForm.duration);

    if (
      !name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(duration) ||
      duration <= 0
    ) {
      return;
    }

    if (editingServiceId !== null) {
      const updated = {
        ...services.find(s => s.id === editingServiceId),
        ...serviceForm,
        name,
        price,
        duration,
        image: serviceForm.image.trim() || "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700",
      };

      setServices(prev =>
        prev.map(s => s.id === editingServiceId ? updated : s)
      );

      setSelectedService(prev =>
        prev?.id === editingServiceId ? updated : prev
      );
    } else {
      const created = {
        id: Date.now(),
        name,
        description: serviceForm.description.trim() || "Serviço profissional da barbearia.",
        price,
        duration,
        image: serviceForm.image.trim() || "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700",
      };

      setServices(prev => [...prev, created]);
    }

    setServiceEditorOpen(false);
    setEditingServiceId(null);
  }

  function deleteService(id) {
    const service = services.find(s => s.id === id);

    if (!service || !window.confirm('Deseja excluir o serviço "' + service.name + '"?')) {
      return;
    }

    setServices(prev => prev.filter(s => s.id !== id));

    setSelectedService(prev =>
      prev?.id === id ? null : prev
    );
  }

  function updateStatus(id,status){setAppointments(prev=>prev.map(a=>a.id===id?{...a,status}:a));}
  function findCustomerAppointments(e) {
    e.preventDefault();
    const phone = lookupPhone.replace(/\\D/g, "");
    if (phone.length < 10) { window.alert("Informe o WhatsApp com DDD usado no agendamento."); return; }
    setLookupResults(appointments.filter(a => a.phone === phone && a.status !== "Cancelado").sort((a,b) => (a.dateISO + a.time).localeCompare(b.dateISO + b.time)));
  }
  function cancelCustomerAppointment(appointment) {
    if (!window.confirm("Deseja realmente cancelar este agendamento?")) return;
    setAppointments(prev => prev.map(a => a.id === appointment.id ? { ...a, status: "Cancelado", cancelledAt: new Date().toISOString() } : a));
    setLookupResults(prev => (prev || []).filter(a => a.id !== appointment.id));
  }
  function cancelAndReschedule(appointment) {
    if (!window.confirm("O horário atual será cancelado. Deseja continuar para escolher outro horário?")) return;
    setAppointments(prev => prev.map(a => a.id === appointment.id ? { ...a, status: "Cancelado", cancelledAt: new Date().toISOString() } : a));
    const service = services.find(s => s.id === appointment.serviceId) || { id: appointment.serviceId, name: appointment.service, price: appointment.price, duration: appointment.duration };
    setSelectedService(service);
    setSelectedDate(appointment.dateISO);
    setSelectedTime("");
    setCustomer({ name: appointment.name, phone: appointment.phone });
    setLookupResults(null);
    document.getElementById("agendar")?.scrollIntoView({ behavior: "smooth" });
  }
  function addAvailability(e){e.preventDefault();if(!slotDate||!slotTime)return;if(slotDate<today||(slotDate===today&&toMinutes(slotTime)<=new Date().getHours()*60+new Date().getMinutes())){window.alert("Escolha uma data e um horário futuros.");return;}if(slots.some(s=>s.date===slotDate&&s.time===slotTime)){window.alert("Esse horário já foi cadastrado.");return;}setSlots(prev=>[...prev,{id:"slot-"+Date.now(),date:slotDate,time:slotTime,active:true}]);}
  function toggleSlot(id){setSlots(prev=>prev.map(s=>s.id===id?{...s,active:!s.active}:s));const current=slots.find(s=>s.id===id);if(current&&current.active&&current.date===selectedDate&&current.time===selectedTime)setSelectedTime("");}
  function deleteSlot(id){const slot=slots.find(s=>s.id===id);const occupied=slot&&appointments.some(a=>a.dateISO===slot.date&&a.time===slot.time&&a.status!=="Cancelado");if(occupied){window.alert("Esse horário possui um agendamento. Cancele-o antes de excluir.");return;}setSlots(prev=>prev.filter(s=>s.id!==id));}

  const whatsappMessage = booking
    ? encodeURIComponent(`Olá! Meu agendamento no Allan Barber foi realizado.
Serviço: ${booking.service}
Data: ${booking.date}
Horário: ${booking.time}
Valor: ${money(booking.price)}`)
    : "";

  if (adminOpen) {
    return (
      <div className="admin-shell" data-theme={theme}>
        {!loggedIn ? (
          <div className="login-screen">
            <button className="back-link" onClick={() => setAdminOpen(false)}>
              ← Voltar ao site
            </button>

            <ThemeToggle theme={theme} setTheme={setTheme} />

            <div className="login-card">
              <div className="brand-mark">AB<span>.</span></div>
              <p className="eyebrow">ÁREA RESTRITA</p>
              <h1>Acesso profissional</h1>
              <p className="muted">Entre para gerenciar sua barbearia.</p>

              <form onSubmit={login}>
                <label>E-mail</label>
                <input
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <label>Senha</label>
                <input
                  type="password"
                  placeholder="Sua senha"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />

                <button className="primary-button full-button">
                  Entrar no painel <span>→</span>
                </button>
              </form>

              {loginError && <p className="form-error" role="alert">{loginError}</p>}
              <div className="local-access-note">
                <strong>Acesso local de desenvolvimento</strong>
                <span>E-mail: {LOCAL_ADMIN_EMAIL}</span><span>Senha: {LOCAL_ADMIN_PASSWORD}</span>
                <small>Credenciais temporárias para testar localmente. Não utilize em publicação pública; a autenticação real será configurada depois.</small>
              </div>
            </div>
          </div>
        ) : (
          <div className="dashboard">
            <aside className="sidebar">
              <div className="brand-mark">AB<span>.</span></div>
              <p className="sidebar-label">MENU PRINCIPAL</p>

              {[
                ["overview", "▦", "Visão geral"],
                ["appointments", "▤", "Agendamentos"],
                ["availability", "◷", "Horários"],
                ["services", "✂", "Serviços"],
                ["finance", "◈", "Financeiro"],
              ].map(([id, icon, label]) => (
                <button
                  key={id}
                  className={`side-link ${activeTab === id ? "active" : ""}`}
                  onClick={() => setActiveTab(id)}
                >
                  <span>{icon}</span>{label}
                </button>
              ))}

              <button
                className="side-link logout"
                onClick={() => {
                  setLoggedIn(false);
                  setAdminOpen(false);
                }}
              >
                ↪ Sair do painel
              </button>

              <div className="sidebar-footer">
                <span className="online-dot" /> Allan Barber<br />
                <small>Administrador</small>
              </div>
            </aside>

            <main className="dashboard-main">
              <header className="dashboard-header">
                <div>
                  <p className="eyebrow">ALLAN BARBER / PAINEL</p>
                  <h1>
                    {activeTab === "overview"
                      ? "Visão geral"
                      : activeTab === "appointments"
                      ? "Agendamentos"
                      : activeTab === "availability"
                      ? "Disponibilidade"
                      : activeTab === "services"
                      ? "Serviços"
                      : "Financeiro"}
                  </h1>
                </div>

                <div className="header-actions">
                  <ThemeToggle theme={theme} setTheme={setTheme} />
                  <button className="outline-button" onClick={() => setAdminOpen(false)}>
                    Ver site ↗
                  </button>
                </div>
              </header>

              {activeTab === "overview" && (
                <>
                  <p className="muted">Acompanhe o movimento da sua barbearia.</p>

                  <div className="stats-grid">
                    <Stat title="Agendamentos hoje" value={todayAppointments.length} icon="▤" />
                    <Stat title="Concluídos" value={completed.length} icon="✓" />
                    <Stat title="Próximos clientes" value={upcomingAppointments.filter(a => a.status === "Confirmado" || a.status === "Pendente").length} icon="◷" />
                    <Stat title="Faturamento registrado" value={money(revenue)} icon="R$" />
                  </div>

                  <section className="panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Próximos atendimentos</h2>
                        <p>Resumo dos próximos horários reservados</p>
                      </div>
                      <button className="text-button" onClick={() => setActiveTab("appointments")}>
                        Ver todos →
                      </button>
                    </div>

                    <AppointmentTable
                      appointments={upcomingAppointments.slice(0, 5)}
                      updateStatus={updateStatus}
                    />
                  </section>
                </>
              )}

              {activeTab === "availability" && (
                <section className="panel">
                  <div className="panel-heading"><div><h2>Definir horários disponíveis</h2><p>Somente horários cadastrados aqui serão exibidos aos clientes.</p></div></div>
                  <form className="availability-form" onSubmit={addAvailability}>
                    <label>Data<input type="date" min={today} value={slotDate} onChange={e => setSlotDate(e.target.value)} required /></label>
                    <label>Horário<input type="time" value={slotTime} onChange={e => setSlotTime(e.target.value)} required /></label>
                    <button className="primary-button" type="submit">Adicionar horário +</button>
                  </form>
                  <div className="availability-list">
                    <div className="panel-heading"><div><h3>Horários cadastrados</h3><p>{slots.length} horários no total</p></div></div>
                    {slots.length === 0 ? <p className="empty-services">Nenhum horário cadastrado. Adicione as datas e os horários em que Allan poderá atender.</p> :
                      [...slots].sort((a,b) => (a.date + " " + a.time).localeCompare(b.date + " " + b.time)).map(slot => {
                        const occupied = appointments.some(a => a.dateISO === slot.date && a.time === slot.time && a.status !== "Cancelado");
                        return <div className="availability-item" key={slot.id}>
                          <div><strong>{dateLabel(slot.date)} · {slot.time}</strong><small>{occupied ? "Possui agendamento" : slot.active ? "Disponível para reserva" : "Bloqueado"}</small></div>
                          <div className="availability-actions">
                            <button type="button" className="outline-button" disabled={occupied} onClick={() => toggleSlot(slot.id)}>{slot.active ? "Bloquear" : "Liberar"}</button>
                            <button type="button" className="delete-service-button" disabled={occupied} onClick={() => deleteSlot(slot.id)}>Excluir</button>
                          </div>
                        </div>;
                      })}
                  </div>
                </section>
              )}

              {activeTab === "appointments" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Todos os agendamentos</h2>
                      <p>Gerencie seus atendimentos</p>
                    </div>
                    <span className="count-pill">{appointments.length} registros</span>
                  </div>

                  <AppointmentTable
                    appointments={appointments}
                    updateStatus={updateStatus}
                  />
                </section>
              )}

              {activeTab === "services" && (
                <section className="panel">
                  <div className="panel-heading services-admin-heading">
                    <div>
                      <h2>Catálogo de serviços</h2>
                      <p>Edite preços, atualize cortes ou cadastre novos serviços.</p>
                    </div>

                    <button
                      type="button"
                      className="primary-button add-service-button"
                      onClick={openNewService}
                    >
                      + Adicionar corte
                    </button>
                  </div>

                  {serviceEditorOpen && (
                    <form className="service-editor" onSubmit={saveService}>
                      <div className="service-editor-heading">
                        <div>
                          <h3>{editingServiceId !== null ? "Editar serviço" : "Novo serviço"}</h3>
                          <p>As alterações serão publicadas no catálogo do cliente após salvar.</p>
                        </div>

                        <button
                          type="button"
                          className="editor-close"
                          onClick={() => setServiceEditorOpen(false)}
                          aria-label="Fechar"
                        >
                          ×
                        </button>
                      </div>

                      <div className="service-editor-grid">
                        <label>
                          Nome do corte/serviço
                          <input
                            value={serviceForm.name}
                            onChange={e => setServiceForm({ ...serviceForm, name: e.target.value })}
                            placeholder="Ex.: Corte infantil"
                            required
                          />
                        </label>

                        <label>
                          Preço (R$)
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={serviceForm.price}
                            onChange={e => setServiceForm({ ...serviceForm, price: e.target.value })}
                            placeholder="Ex.: 35,00"
                            required
                          />
                        </label>

                        <label>
                          Duração (minutos)
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={serviceForm.duration}
                            onChange={e => setServiceForm({ ...serviceForm, duration: e.target.value })}
                            placeholder="Ex.: 40"
                            required
                          />
                        </label>

                        <label className="service-description-field">
                          Descrição
                          <input
                            value={serviceForm.description}
                            onChange={e => setServiceForm({ ...serviceForm, description: e.target.value })}
                            placeholder="Descreva brevemente o serviço"
                          />
                        </label>

                        <label className="service-image-field">
                          URL da imagem (opcional)
                          <input
                            type="url"
                            value={serviceForm.image}
                            onChange={e => setServiceForm({ ...serviceForm, image: e.target.value })}
                            placeholder="https://..."
                          />
                        </label>
                      </div>

                      <div className="service-editor-actions">
                        <button
                          type="button"
                          className="outline-button"
                          onClick={() => setServiceEditorOpen(false)}
                        >
                          Cancelar
                        </button>

                        <button type="submit" className="primary-button">
                          {editingServiceId !== null ? "Salvar alterações" : "Cadastrar serviço"} →
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="admin-services">
                    {services.map(s => (
                      <div className="admin-service admin-service-manage" key={s.id}>
                        <div className="admin-service-main">
                          <strong>{s.name}</strong>
                          <p>{s.duration} minutos · {s.description}</p>
                        </div>

                        <strong className="admin-service-price">{money(s.price)}</strong>

                        <div className="admin-service-actions">
                          <button
                            type="button"
                            className="outline-button"
                            onClick={() => openEditService(s)}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="delete-service-button"
                            onClick={() => deleteService(s.id)}
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {services.length === 0 && (
                    <p className="empty-services">
                      Nenhum serviço cadastrado. Use “Adicionar corte” para criar o primeiro.
                    </p>
                  )}

                  <p className="demo-note">
                    Ao salvar, o catálogo público é atualizado imediatamente neste navegador.
                    Os dados ficam salvos localmente nesta demonstração.
                  </p>
                </section>
              )}

              {activeTab === "finance" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Resumo financeiro</h2>
                      <p>Valores dos atendimentos marcados como concluídos</p>
                    </div>
                  </div>

                  <div className="finance-total">
                    <span>Faturamento registrado</span>
                    <strong>{money(revenue)}</strong>
                  </div>

                  <div className="finance-row">
                    <span>Atendimentos concluídos</span>
                    <strong>{completed.length}</strong>
                  </div>

                  <div className="finance-row">
                    <span>Ticket médio</span>
                    <strong>{money(completed.length ? revenue / completed.length : 0)}</strong>
                  </div>

                  <p className="local-data-note">O faturamento considera os atendimentos marcados como concluídos neste navegador. O controle de pagamento será adicionado na integração com o banco de dados.</p>
                </section>
              )}
            </main>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="site" data-theme={theme}>
      <div className="top-strip">
        <span>✦</span> ATENDIMENTO COM HORA MARCADA
        <span className="top-divider">|</span> AREIAS · RECIFE - PE
      </div>

      <header className="site-header">
        <a href="#inicio" className="site-brand">
          <span className="brand-icon">AB</span>
          <span>ALLAN <b>BARBER</b><small>BARBEARIA & ESTILO</small></span>
        </a>

        <nav>
          <a href="#inicio">Início</a>
          <a href="#servicos">Serviços</a>
          <a href="#agendar">Agendamento</a>
        </nav>

        <div className="header-actions">
          <ThemeToggle theme={theme} setTheme={setTheme} />
        </div>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-content">
            <p className="eyebrow">
              <span className="red-line" /> BARBEARIA ALLAN BARBER · RECIFE
            </p>

            <h1>SEU ESTILO.<br /><span>NOSSO</span> TRABALHO.</h1>

            <p className="hero-description">
              Mais que um corte, uma experiência. Escolha seu serviço e reserve seu horário com praticidade.
            </p>

            <a href="#agendar" className="primary-button">
              AGENDAR MEU HORÁRIO <span>→</span>
            </a>

            <div className="hero-details">
              <div><strong>TER–SÁB</strong><span>09h às 19h30</span></div>
              <div><strong>DOMINGO</strong><span>09h às 13h30</span></div>
            </div>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=1100"
              alt="Corte masculino profissional"
            />
            <div className="hero-image-label">
              <span>01</span>
              <div>
                <strong>PRECISÃO EM CADA DETALHE</strong>
                <small>ESTILO QUE REPRESENTA VOCÊ</small>
              </div>
            </div>
            <div className="hero-red-block" />
          </div>

          <div className="hero-watermark">AB</div>
        </section>

        <section className="trust-bar">
          <div><span>✂</span><strong>ATENDIMENTO PERSONALIZADO</strong></div>
          <div><span>◷</span><strong>HORÁRIO RESERVADO</strong></div>
          <div><span>✦</span><strong>QUALIDADE EM CADA CORTE</strong></div>
        </section>

        <section className="services-section" id="servicos">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ESCOLHA SEU ESTILO</p>
              <h2>NOSSOS <span>SERVIÇOS</span></h2>
            </div>
            <p>Confira as opções disponíveis<br />e escolha o que combina com você.</p>
          </div>

          <div className="services-grid">
            {services.map(service => (
              <article
                className={`service-card ${selectedService?.id === service.id ? "selected" : ""}`}
                key={service.id}
              >
                <div className="service-image">
                  <img src={service.image} alt={service.name} />
                  <span className="service-number">0{service.id}</span>
                </div>

                <div className="service-info">
                  <div>
                    <h3>{service.name}</h3>
                    <p>{service.description}</p>
                  </div>

                  <div className="service-bottom">
                    <strong>{money(service.price)}</strong>
                    <span>{service.duration} min</span>
                  </div>

                  <button
                    className="service-select"
                    onClick={() => {
                      setSelectedService(service); setSelectedTime(""); document.getElementById("agendar")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    ESCOLHER SERVIÇO <span>→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="booking-section" id="agendar">
          <div className="booking-intro">
            <p className="eyebrow">RESERVE SEU MOMENTO</p>
            <h2>SEU PRÓXIMO<br /><span>CORTE COMEÇA AQUI.</span></h2>
            <p>
              Agende em poucos passos. Escolha o serviço, selecione o melhor horário e deixe o resto com a gente.
            </p>
            <div className="booking-contact">
              <span>⌖</span>
              <div>
                <strong>Rua Olímpio Costa, 87</strong>
                <small>Areias, Recife - PE</small>
              </div>
            </div>
          </div>

          <form className="booking-form" onSubmit={submitBooking}>
            <div className="form-title">
              <span>01</span>
              <div>
                <h3>Escolha seu serviço</h3>
                <p>Selecione uma opção do catálogo.</p>
              </div>
            </div>

            <div className="mini-services">
              {services.map(s => (
                <button
                  type="button"
                  key={s.id}
                  className={selectedService?.id === s.id ? "chosen" : ""}
                  onClick={() => { setSelectedService(s); setSelectedTime(""); }}
                >
                  <span>{s.name}</span>
                  <strong>{money(s.price)}</strong>
                </button>
              ))}
            </div>

            <div className="form-title">
              <span>02</span>
              <div>
                <h3>Escolha data e horário</h3>
                <p>Selecione quando deseja ser atendido.</p>
              </div>
            </div>

            <div className="date-list">
              {dates.map((d) => {
                const dayAvailable = slots.some(slot => slot.active && slot.date === d.key && isSlotInFuture(slot) && (!selectedService || !hasConflict(slot, selectedService, appointments)));
                return <button type="button" key={d.key} disabled={!dayAvailable}
                  className={selectedDate === d.key ? "chosen" : ""}
                  onClick={() => { setSelectedDate(d.key); setSelectedTime(""); }}>
                  <small>{d.day}</small><strong>{d.number}</strong><small>{d.month}</small>
                </button>;
              })}
            </div>

            <div className="time-list">
              {availableTimes.map(slot => <button type="button" key={slot.id} className={selectedTime === slot.time ? "chosen" : ""} onClick={() => setSelectedTime(slot.time)}>{slot.time}</button>)}
            </div>
            {!selectedService && <p className="schedule-hint">Selecione um serviço para consultar os horários disponíveis.</p>}
            {selectedService && availableTimes.length === 0 && <p className="schedule-hint">Não há horários disponíveis nesta data. Escolha outra data ou entre em contato com a barbearia.</p>}

            <div className="form-title">
              <span>03</span>
              <div>
                <h3>Seus dados</h3>
                <p>Para identificarmos seu agendamento.</p>
              </div>
            </div>

            <div className="customer-fields">
              <input
                placeholder="Seu nome completo"
                value={customer.name}
                onChange={e => setCustomer({ ...customer, name: e.target.value })}
                required
              />

              <input
                placeholder="WhatsApp / telefone com DDD"
                value={customer.phone}
                onChange={e => setCustomer({ ...customer, phone: e.target.value })}
                required
              />
            </div>

            {selectedService && (
              <div className="booking-summary">
                <span>{selectedService.name}</span>
                <strong>{money(selectedService.price)}</strong>
              </div>
            )}

            <button
              className="primary-button full-button"
              type="submit"
              disabled={!selectedService || !selectedTime}
            >
              CONFIRMAR AGENDAMENTO <span>→</span>
            </button>

            <small className="form-disclaimer">
              O horário será registrado neste navegador. A sincronização entre dispositivos será habilitada na integração com banco de dados.
            </small>
          </form>
        </section>
      </main>

      <section className="customer-manage-section" id="meu-agendamento">
        <div className="customer-manage-inner">
          <div>
            <p className="eyebrow">PRECISOU MUDAR OS PLANOS?</p>
            <h2>GERENCIE SEU <span>AGENDAMENTO.</span></h2>
            <p>Consulte seus horários usando o WhatsApp informado na reserva. Você pode cancelar ou escolher outro horário.</p>
          </div>
          <div className="customer-manage-card">
            <form className="customer-lookup-form" onSubmit={findCustomerAppointments}>
              <label htmlFor="lookup-phone">WhatsApp usado no agendamento</label>
              <input id="lookup-phone" value={lookupPhone} onChange={e => setLookupPhone(e.target.value)} placeholder="DDD + número" inputMode="tel" required />
              <button type="submit" className="primary-button">CONSULTAR AGENDAMENTOS →</button>
            </form>
            {lookupResults && (
              <div className="customer-lookup-results">
                {lookupResults.length === 0 ? <p>Nenhum agendamento ativo encontrado para esse número.</p> : lookupResults.map(a => (
                  <article className="customer-appointment-card" key={a.id}>
                    <div><strong>{a.service}</strong><span>{a.date} · {a.time} · {money(a.price)}</span><small>Duração: {a.duration} minutos</small></div>
                    <div className="customer-appointment-actions">
                      <button type="button" className="outline-button" onClick={() => cancelAndReschedule(a)}>Remarcar</button>
                      <button type="button" className="delete-service-button" onClick={() => cancelCustomerAppointment(a)}>Cancelar</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <small className="customer-lookup-note">Nesta versão de testes, a consulta é feita no navegador em que o agendamento foi registrado. A consulta segura e sincronizada será habilitada com o banco de dados.</small>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <a href="#inicio" className="site-brand">
          <span className="brand-icon">AB</span>
          <span>ALLAN <b>BARBER</b><small>BARBEARIA & ESTILO</small></span>
        </a>

        <p>Rua Olímpio Costa, 87 · Areias · Recife - PE</p>
        <a href="#meu-agendamento">Gerenciar agendamento</a>
        <span>© 2026 ALLAN BARBER · TODOS OS DIREITOS RESERVADOS</span>
      </footer>

      {booking && (
        <div className="modal-backdrop">
          <div className="confirmation-modal">
            <div className="success-icon">✓</div>
            <p className="eyebrow">RESERVA REALIZADA</p>
            <h2>HORÁRIO SOLICITADO!</h2>
            <p>Obrigado, {booking.name}. Confira os detalhes do seu agendamento.</p>

            <div className="confirmation-details">
              <div><span>Serviço</span><strong>{booking.service}</strong></div>
              <div><span>Data</span><strong>{booking.date}</strong></div>
              <div><span>Horário</span><strong>{booking.time}</strong></div>
              <div><span>Valor</span><strong>{money(booking.price)}</strong></div>
            </div>

            <a
              className="primary-button full-button"
              href={`https://wa.me/?text=${whatsappMessage}`}
              target="_blank"
              rel="noreferrer"
            >
              ENVIAR PELO WHATSAPP ↗
            </a>

            <button className="text-button close-modal" onClick={closeBooking}>
              Voltar ao início
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ThemeToggle({ theme, setTheme }) {
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      title={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
    >
      <span aria-hidden="true">{isDark ? "☀" : "☾"}</span>
      <span>{isDark ? "Tema claro" : "Tema escuro"}</span>
    </button>
  );
}

function Stat({ title, value, icon }) {
  return (
    <div className="stat-card">
      <span className="stat-icon">{icon}</span>
      <p>{title}</p>
      <strong>{value}</strong>
      <small>Dados salvos neste navegador</small>
    </div>
  );
}

function AppointmentTable({ appointments, updateStatus }) {
  return (
    <div className="table-scroll">
      <table className="appointments-table">
        <thead>
          <tr>
            <th>CLIENTE</th>
            <th>SERVIÇO</th><th>DATA</th><th>HORÁRIO</th>
            <th>VALOR</th>
            <th>STATUS</th>
          </tr>
        </thead>

        <tbody>
          {appointments.map(a => (
            <tr key={a.id}>
              <td><strong>{a.name}</strong></td>
              <td>{a.service}</td><td>{a.date || "—"}</td><td>{a.time}</td>
              <td>{money(a.price)}</td>
              <td>
                <select
                  value={a.status}
                  onChange={e => updateStatus(a.id, e.target.value)}
                >
                  <option>Confirmado</option>
                  <option>Concluído</option>
                  <option>Pendente</option>
                  <option>Cancelado</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;