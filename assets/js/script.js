// ========== PÁGINA EXPLORAR ==========
// Solo se ejecuta si la página tiene la grilla de publicaciones
if (document.getElementById("publicaciones")) {

    // Se llenan con los datos de publicaciones.json
    const publicaciones = [];
    const nombres = {};
    let listaTableros = [];

    const detalle = document.getElementById("detalle");
    const detalleTitulo = document.getElementById("detalle-titulo");
    const detalleVideos = document.getElementById("detalle-videos");

    const tutorial = document.getElementById("tutorial");
    const tutorialMedia = document.getElementById("tutorial-media");
    const tutorialTitulo = document.getElementById("tutorial-titulo");
    const tutorialPasos = document.getElementById("tutorial-pasos");
    const encabezado = document.querySelector(".encabezado");
    let entradas = 0;                       // para saber si se puede volver atrás

    const POR_TANDA = 4;                    // cuántos videos se cargan cada vez

    const busqueda = document.getElementById("busqueda");
    const botonFiltro = document.getElementById("boton-filtro");
    const panelFiltros = document.getElementById("filtros");
    const botonesFiltro = document.querySelectorAll("[data-filtro]");
    const botonesVista = document.querySelectorAll("[data-vista]");
    const grilla = document.getElementById("publicaciones");
    const tableros = document.getElementById("tableros");
    const molde = document.getElementById("molde");
    const vacio = document.getElementById("vacio");
    const fin = document.getElementById("fin");
    const centinela = document.getElementById("centinela");

    let vista = "publicaciones";
    let categoria = "todas";
    let resultados = [];                    // publicaciones que coinciden
    let mostradas = 0;                      // cuántas ya están en pantalla

    // pasa a minúsculas y quita tildes, así "talon" encuentra "talón"
    const limpiar = (texto) => texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const coincide = (texto, cat) =>
        limpiar(texto).includes(limpiar(busqueda.value.trim())) && (categoria === "todas" || cat === categoria);

    function crearTarjeta(datos) {
        const tarjeta = molde.content.firstElementChild.cloneNode(true);
        const video = tarjeta.querySelector("video");
        const textos = tarjeta.querySelectorAll("span");

        // la tarjeta ya no reproduce: al hacer clic abre el tutorial
        video.controls = false;
        video.tabIndex = -1;
        const abrir = () => { entradas++; location.hash = "publicacion=" + datos.id; };
        tarjeta.addEventListener("click", abrir);
        tarjeta.tabIndex = 0;
        tarjeta.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });

        video.addEventListener("error", () => video.remove());   // si falta el archivo, queda el ícono
        video.src = datos.video;
        video.setAttribute("aria-label", datos.titulo);

        tarjeta.querySelector("h2").textContent = datos.titulo;
        textos[0].textContent = nombres[datos.categoria];
        textos[1].textContent = datos.hace;
        return tarjeta;
    }

    // agrega la siguiente tanda al final de la grilla
    function cargarMas() {
        if (vista !== "publicaciones" || grilla.hidden) return;

        resultados.slice(mostradas, mostradas + POR_TANDA).forEach((datos) => grilla.appendChild(crearTarjeta(datos)));
        mostradas = Math.min(mostradas + POR_TANDA, resultados.length);
        fin.hidden = mostradas < resultados.length || resultados.length === 0;

        // vuelve a revisar: en pantallas altas el final puede seguir visible
        observador.unobserve(centinela);
        if (mostradas < resultados.length) observador.observe(centinela);
    }

    // avisa cuando el usuario se acerca al final (400px antes)
    const observador = new IntersectionObserver((entradas) => {
        if (entradas[0].isIntersecting) cargarMas();
    }, { rootMargin: "400px" });

    // crea un elemento con su clase y su texto
    function crear(etiqueta, clase, texto = "") {
        const elemento = document.createElement(etiqueta);
        elemento.className = clase;
        elemento.textContent = texto;
        return elemento;
    }

    const videosDe = (tablero) =>
        tablero.publicaciones.map((id) => publicaciones.find((p) => p.id === id)).filter(Boolean);

    // tarjeta grande: 4 miniaturas a la izquierda, título y lista a la derecha
    function crearTablero(tablero) {
        const videos = videosDe(tablero);
        const enlace = crear("a", "tablero");
        enlace.href = "#tablero=" + tablero.id;

        const miniaturas = crear("div", "miniaturas");
        for (let i = 0; i < 4; i++) {
            const caja = crear("div", "miniatura");
            caja.appendChild(crear("i", "ph ph-image"));
            if (videos[i] && videos[i].miniatura) {
                const imagen = crear("img", "");
                imagen.src = videos[i].miniatura;
                imagen.alt = "";
                imagen.onerror = () => imagen.remove();
                caja.appendChild(imagen);
            }
            miniaturas.appendChild(caja);
        }

        const info = crear("div", "info");
        const lista = crear("ul", "");
        videos.slice(0, 7).forEach((video) => lista.appendChild(crear("li", "", video.titulo)));
        info.append(crear("h2", "", tablero.titulo), lista);
        if (videos.length > 7) info.appendChild(crear("span", "mas", "+" + (videos.length - 7)));
        info.appendChild(crear("span", "hace", tablero.hace));

        enlace.append(miniaturas, info);
        return enlace;
    }

    // arma la pantalla del tutorial: video o imagen arriba, pasos abajo
    function mostrarTutorial(datos) {
        const esImagen = /\.(png|jpe?g|webp|gif)$/i.test(datos.video);
        const media = crear(esImagen ? "img" : "video", "");
        if (esImagen) {
            media.alt = datos.titulo;
        } else {
            media.controls = true;
            media.playsInline = true;
        }
        media.onerror = () => media.remove();   // si falta el archivo, queda el ícono
        media.src = datos.video;
        tutorialMedia.replaceChildren(crear("i", "ph ph-play-circle"), media);

        tutorialTitulo.textContent = datos.titulo;
        tutorialPasos.replaceChildren(...(datos.pasos || []).slice(0, 6).map((paso) => {
            const item = crear("li", "");
            item.append(crear("h3", "", paso.titulo), crear("p", "", paso.descripcion));
            return item;
        }));
    }

    // se ejecuta al buscar, filtrar, cambiar de pestaña o entrar a un tablero
    function actualizar() {
        const publicacion = publicaciones.find((p) => location.hash === "#publicacion=" + p.id);
        tutorial.hidden = !publicacion;
        encabezado.hidden = Boolean(publicacion);
        tutorialMedia.replaceChildren();    // detiene el video al salir
        if (publicacion) {
            observador.unobserve(centinela);
            grilla.hidden = tableros.hidden = detalle.hidden = fin.hidden = vacio.hidden = true;
            mostrarTutorial(publicacion);
            return;
        }

        const abierto = listaTableros.find((t) => location.hash === "#tablero=" + t.id);
        const enPublicaciones = !abierto && vista === "publicaciones";
        let visibles = 0;

        observador.unobserve(centinela);
        grilla.hidden = !enPublicaciones;
        tableros.hidden = abierto !== undefined || vista !== "tableros";
        detalle.hidden = !abierto;
        grilla.replaceChildren();
        tableros.replaceChildren();
        detalleVideos.replaceChildren();
        fin.hidden = true;

        if (abierto) {
            const videos = videosDe(abierto).filter((p) => coincide(p.titulo, p.categoria));
            detalleTitulo.textContent = abierto.titulo;
            videos.forEach((datos) => detalleVideos.appendChild(crearTarjeta(datos)));
            visibles = videos.length;
        } else if (enPublicaciones) {
            resultados = publicaciones.filter((p) => coincide(p.titulo + " " + nombres[p.categoria], p.categoria));
            mostradas = 0;
            visibles = resultados.length;
            cargarMas();
        } else {
            const encontrados = listaTableros.filter((t) =>
                coincide(t.titulo + " " + videosDe(t).map((p) => p.titulo).join(" "), t.categoria));
            encontrados.forEach((t) => tableros.appendChild(crearTablero(t)));
            visibles = encontrados.length;
        }

        vacio.hidden = visibles > 0;
    }

    // al entrar o salir de un tablero (también con el botón "atrás" del navegador)
    function navegar() {
        if (location.hash.startsWith("#tablero")) {
            vista = "tableros";
            marcar(botonesVista, document.querySelector('[data-vista="tableros"]'));
        }
        // limpia la búsqueda y el filtro para no esconder videos
        busqueda.value = "";
        categoria = "todas";
        marcar(botonesFiltro, document.querySelector('[data-filtro="todas"]'));
        actualizar();
        window.scrollTo(0, 0);
    }

    window.addEventListener("hashchange", navegar);

    document.getElementById("volver").addEventListener("click", () => {
        if (entradas > 0) {
            entradas--;
            history.back();                 // regresa a donde estabas
        } else {
            location.hash = "";             // se abrió el enlace directamente
        }
    });

    // marca como activo solo el botón elegido
    function marcar(botones, elegido) {
        botones.forEach((boton) => boton.setAttribute("aria-pressed", boton === elegido));
    }

    // al reproducir un video, pausa los demás
    document.addEventListener("play", (evento) => {
        document.querySelectorAll("video").forEach((video) => {
            if (video !== evento.target) video.pause();
        });
    }, true);

    busqueda.addEventListener("input", actualizar);

    botonFiltro.addEventListener("click", () => {
        panelFiltros.hidden = !panelFiltros.hidden;
        botonFiltro.setAttribute("aria-expanded", !panelFiltros.hidden);
    });

    botonesFiltro.forEach((boton) => {
        boton.addEventListener("click", () => {
            categoria = boton.dataset.filtro;
            marcar(botonesFiltro, boton);
            actualizar();
        });
    });

    botonesVista.forEach((boton) => {
        boton.addEventListener("click", () => {
            vista = boton.dataset.vista;
            history.replaceState(null, "", location.pathname);   // sale del tablero abierto
            marcar(botonesVista, boton);
            actualizar();
        });
    });

    // lee el JSON y junta todo en una sola lista, de la más nueva a la más antigua
    async function cargarDatos() {
        try {
            const respuesta = await fetch("data/publicaciones.json");
            if (!respuesta.ok) throw new Error("No se encontró el archivo JSON");
            const datos = await respuesta.json();

            datos.categorias.forEach((cat) => {
                nombres[cat.id] = cat.nombre;
                cat.subcategorias.forEach((sub) => {
                    sub.publicaciones.forEach((p) => publicaciones.push({ ...p, categoria: cat.id }));
                });
            });
            publicaciones.sort((a, b) => a.orden - b.orden);

            listaTableros = datos.tableros;

            navegar(); // primera carga
        } catch (error) {
            console.error(error);
            vacio.textContent = "No se pudieron cargar las publicaciones.";
            vacio.hidden = false;
        }
    }

    cargarDatos();
}



// ========== ME GUSTA Y GUARDADOS ==========
// Lee y escribe las listas en el navegador
function leerLista(nombre) {
    try { return JSON.parse(localStorage.getItem("skatefix-" + nombre)) || []; }
    catch { return []; }
}

// Guarda una lista en el navegador
function guardarLista(nombre, lista) {
    localStorage.setItem("skatefix-" + nombre, JSON.stringify(lista));
}

// Lee un dato guardado (objeto); si no hay nada, devuelve uno vacío
function leerObjeto(nombre) {
    try { return JSON.parse(localStorage.getItem("skatefix-" + nombre)) || {}; }
    catch { return {}; }
}

// Agrega los botones dentro del tutorial (en explorar.html)
if (document.getElementById("tutorial")) {
    const acciones = document.createElement("div");
    acciones.className = "acciones";

    const botones = [["likes", "Me gusta"], ["guardados", "Guardar"]].map(([lista, texto]) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "boton";
        boton.textContent = texto;
        boton.addEventListener("click", () => {
            const id = location.hash.replace("#publicacion=", "");
            const ids = leerLista(lista);
            const nuevos = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
            localStorage.setItem("skatefix-" + lista, JSON.stringify(nuevos));
            pintar();
        });
        acciones.appendChild(boton);
        return { boton, lista };
    });

    // marca en rojo lo que ya está elegido
    function pintar() {
        const id = location.hash.replace("#publicacion=", "");
        botones.forEach(({ boton, lista }) => boton.setAttribute("aria-pressed", leerLista(lista).includes(id)));
    }

    document.getElementById("tutorial-titulo").after(acciones);
    window.addEventListener("hashchange", pintar);
    pintar();
}

// ========== PÁGINA CREAR ==========
if (document.getElementById("crear")) {
    const MAXIMO = 6;
    const formVideo = document.getElementById("form-video");
    const formTablero = document.getElementById("form-tablero");
    const listaPasos = document.getElementById("lista-pasos");
    const agregarPaso = document.getElementById("agregar-paso");
    const contador = document.getElementById("contador");
    const archivo = document.getElementById("archivo");
    const vistaPrevia = document.getElementById("vista-previa");
    const seleccion = document.getElementById("seleccion");
    const sinArchivos = document.getElementById("sin-archivos");
    const mensaje = document.getElementById("mensaje");
    const elegidos = new Set();             // archivos marcados para el tablero
    let todas = [];
    let origen = "likes";

    const marcarBoton = (selector, elegido) =>
        document.querySelectorAll(selector).forEach((b) => b.setAttribute("aria-pressed", b === elegido));

    // --- pasos ---
    function revisarPasos() {
        const total = listaPasos.children.length;
        contador.textContent = total + "/" + MAXIMO;
        agregarPaso.hidden = total >= MAXIMO;
        listaPasos.querySelectorAll(".quitar").forEach((b) => b.hidden = total === 1);
    }

    function nuevoPaso() {
        if (listaPasos.children.length >= MAXIMO) return;
        const item = document.createElement("li");
        item.innerHTML = `
            <input type="text" placeholder="Título del paso" aria-label="Título del paso" maxlength="40" required>
            <input type="text" placeholder="Descripción corta" aria-label="Descripción del paso" maxlength="90" required>
            <button type="button" class="quitar">Quitar</button>`;
        item.querySelector(".quitar").addEventListener("click", () => { item.remove(); revisarPasos(); });
        listaPasos.appendChild(item);
        revisarPasos();
    }

    agregarPaso.addEventListener("click", nuevoPaso);

    // --- vista previa del archivo ---
    function mostrarArchivo() {
        const file = archivo.files[0];
        if (!file) {
            vistaPrevia.innerHTML = '<i class="ph ph-image"></i> Elegir archivo';
            return;
        }
        const media = document.createElement(file.type.startsWith("video") ? "video" : "img");
        media.src = URL.createObjectURL(file);
        media.muted = true;
        media.controls = true;
        vistaPrevia.replaceChildren(media);
    }
    archivo.addEventListener("change", mostrarArchivo);

    // --- archivos para el tablero ---
    function mostrarSeleccion() {
        const ids = leerLista(origen);
        const lista = todas.filter((p) => ids.includes(p.id));
        seleccion.replaceChildren(...lista.map((p) => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "opcion-archivo";
            boton.setAttribute("aria-pressed", elegidos.has(p.id));
            boton.innerHTML = '<span class="foto"><i class="ph ph-image"></i></span><span class="nombre"></span>';
            boton.querySelector(".nombre").textContent = p.titulo;
            boton.addEventListener("click", () => {
                elegidos.has(p.id) ? elegidos.delete(p.id) : elegidos.add(p.id);
                boton.setAttribute("aria-pressed", elegidos.has(p.id));
            });
            return boton;
        }));
        sinArchivos.hidden = lista.length > 0;
    }

    document.querySelectorAll("[data-origen]").forEach((boton) => {
        boton.addEventListener("click", () => {
            origen = boton.dataset.origen;
            marcarBoton("[data-origen]", boton);
            mostrarSeleccion();
        });
    });

    document.querySelectorAll("[data-modo]").forEach((boton) => {
        boton.addEventListener("click", () => {
            formVideo.hidden = boton.dataset.modo !== "video";
            formTablero.hidden = boton.dataset.modo !== "tablero";
            mensaje.textContent = "";
            marcarBoton("[data-modo]", boton);
        });
    });

    // --- publicar (por ahora es una simulación: no guarda nada) ---
    formVideo.addEventListener("submit", (e) => {
        e.preventDefault();

        // guarda los datos del tutorial para verlos en Perfil (el archivo en sí no se guarda)
        const mias = leerLista("mis-publicaciones");
        mias.unshift({
            id: "mia-" + Date.now(),
            titulo: formVideo.querySelector(".campo input").value,
            tipo: archivo.files[0].type.startsWith("video") ? "video" : "imagen",
            etiquetas: [...document.querySelectorAll("#etiquetas [data-etiqueta]")]
                .filter((b) => b.getAttribute("aria-pressed") === "true" && b.dataset.etiqueta !== "todas")
                .map((b) => b.dataset.etiqueta),
            pasos: [...listaPasos.querySelectorAll("li")].map((li) => {
                const [titulo, descripcion] = li.querySelectorAll("input");
                return { titulo: titulo.value, descripcion: descripcion.value };
            }),
            creado: Date.now()
        });
        guardarLista("mis-publicaciones", mias);

        formVideo.reset();
        mostrarArchivo();
        listaPasos.replaceChildren();
        nuevoPaso();
        mensaje.textContent = "¡Publicación lista! (simulación)";
    });

    formTablero.addEventListener("submit", (e) => {
        e.preventDefault();
        if (elegidos.size === 0) {
            mensaje.textContent = "Elige al menos un archivo.";
            return;
        }
        // guarda el tablero para verlo en Perfil
        const mios = leerLista("mis-tableros");
        mios.unshift({
            id: "mio-" + Date.now(),
            titulo: formTablero.querySelector(".campo input").value,
            publicaciones: [...elegidos],
            creado: Date.now()
        });
        guardarLista("mis-tableros", mios);

        formTablero.reset();
        elegidos.clear();
        mostrarSeleccion();
        mensaje.textContent = "¡Tablero listo! (simulación)";
    });

    nuevoPaso();

    fetch("data/publicaciones.json")
        .then((r) => r.json())
        .then((datos) => {
            todas = datos.categorias.flatMap((c) => c.subcategorias.flatMap((s) => s.publicaciones));
            mostrarSeleccion();
        })
        .catch(() => mensaje.textContent = "No se pudo leer data/publicaciones.json");
}



// ========== ETIQUETAS DE CREAR ==========
if (document.getElementById("etiquetas")) {
    const botones = [...document.querySelectorAll("[data-etiqueta]")];
    const todas = botones.find((b) => b.dataset.etiqueta === "todas");
    const categorias = botones.filter((b) => b !== todas);
    const activo = (b) => b.getAttribute("aria-pressed") === "true";

    botones.forEach((boton) => {
        boton.addEventListener("click", () => {
            const nuevo = !activo(boton);
            boton.setAttribute("aria-pressed", nuevo);

            if (boton === todas) {
                // "Todas" marca o desmarca las tres categorías
                categorias.forEach((b) => b.setAttribute("aria-pressed", nuevo));
            } else {
                // "Todas" se enciende solo si las tres están marcadas
                todas.setAttribute("aria-pressed", categorias.every(activo));
            }
        });
    });

    // al publicar, el formulario se reinicia y las etiquetas también
    document.getElementById("form-video").addEventListener("reset", () => {
        botones.forEach((b) => b.setAttribute("aria-pressed", false));
    });
}



// ========== PÁGINA PERFIL ==========
if (document.getElementById("perfil")) {
    const paneles = document.querySelectorAll("[data-panel]");
    const botonesSeccion = document.querySelectorAll("[data-seccion]");

    // Se llenan con los datos de publicaciones.json
    const publicaciones = [];
    const nombres = {};

    // crea un elemento con su clase y su texto
    function crear(etiqueta, clase, texto = "") {
        const elemento = document.createElement(etiqueta);
        elemento.className = clase;
        elemento.textContent = texto;
        return elemento;
    }

    // convierte una fecha en "Hace 2 horas", "Hace 3 días"...
    function hace(fecha) {
        const minutos = Math.floor((Date.now() - fecha) / 60000);
        if (minutos < 1) return "Justo ahora";
        if (minutos < 60) return `Hace ${minutos} min`;
        const horas = Math.floor(minutos / 60);
        if (horas < 24) return `Hace ${horas} ${horas === 1 ? "hora" : "horas"}`;
        const dias = Math.floor(horas / 24);
        return `Hace ${dias} ${dias === 1 ? "día" : "días"}`;
    }

    // imagen o video según la extensión; si falta el archivo se quita y queda el ícono
    function crearMedia(ruta, titulo) {
        const esImagen = /\.(png|jpe?g|webp|gif)$/i.test(ruta);
        const media = crear(esImagen ? "img" : "video", "");
        if (esImagen) {
            media.alt = titulo;
        } else {
            media.muted = true;
            media.playsInline = true;
            media.preload = "metadata";
        }
        media.onerror = () => media.remove();
        media.src = ruta;
        return media;
    }

    // publicación que el usuario creó (todavía sin archivo)
    function crearMia(datos) {
        const tarjeta = crear("div", "tarjeta mia");
        const foto = crear("div", "foto");
        foto.appendChild(crear("i", datos.tipo === "video" ? "ph ph-play-circle" : "ph ph-image"));

        const categorias = datos.etiquetas.map((id) => nombres[id]).filter(Boolean).join(", ");
        const info = crear("p", "datos");
        info.append(crear("span", "", categorias || "Sin etiqueta"), crear("span", "", hace(datos.creado)));

        tarjeta.append(foto, crear("h2", "", datos.titulo), info);
        return tarjeta;
    }

    // publicación guardada: al hacer clic abre su tutorial en Explorar
    function crearTarjeta(datos) {
        const tarjeta = crear("a", "tarjeta");
        tarjeta.href = "explorar.html#publicacion=" + datos.id;

        const foto = crear("div", "foto");
        foto.append(crear("i", "ph ph-play-circle"), crearMedia(datos.video, datos.titulo));

        const info = crear("p", "datos");
        info.append(crear("span", "", nombres[datos.categoria]), crear("span", "", datos.hace));

        tarjeta.append(foto, crear("h2", "", datos.titulo), info);
        return tarjeta;
    }

    // tablero creado por el usuario: 4 miniaturas, título y lista
    function crearTablero(tablero) {
        const videos = tablero.publicaciones.map((id) => publicaciones.find((p) => p.id === id)).filter(Boolean);
        const caja = crear("div", "tablero");

        const miniaturas = crear("div", "miniaturas");
        for (let i = 0; i < 4; i++) {
            const miniatura = crear("div", "miniatura");
            miniatura.appendChild(crear("i", "ph ph-image"));
            if (videos[i]) miniatura.appendChild(crearMedia(videos[i].video, ""));
            miniaturas.appendChild(miniatura);
        }

        const info = crear("div", "info");
        const lista = crear("ul", "");
        videos.slice(0, 7).forEach((video) => lista.appendChild(crear("li", "", video.titulo)));
        info.append(crear("h2", "", tablero.titulo), lista);
        if (videos.length > 7) info.appendChild(crear("span", "mas", "+" + (videos.length - 7)));
        info.appendChild(crear("span", "hace", hace(tablero.creado)));

        caja.append(miniaturas, info);
        return caja;
    }

    // pone las tarjetas en su panel y muestra el aviso si no hay ninguna
    function llenar(nombre, tarjetas) {
        const panel = document.querySelector(`[data-panel="${nombre}"]`);
        panel.firstElementChild.replaceChildren(...tarjetas);
        panel.querySelector(".vacio").hidden = tarjetas.length > 0;
    }

    function mostrar() {
        const guardadas = leerLista("guardados")
            .map((id) => publicaciones.find((p) => p.id === id))
            .filter(Boolean);

        llenar("publicaciones", leerLista("mis-publicaciones").map(crearMia));
        llenar("tableros", leerLista("mis-tableros").map(crearTablero));
        llenar("guardados", guardadas.map(crearTarjeta));
    }

    // cambia de pestaña
    botonesSeccion.forEach((boton) => {
        boton.addEventListener("click", () => {
            paneles.forEach((panel) => panel.hidden = panel.dataset.panel !== boton.dataset.seccion);
            botonesSeccion.forEach((b) => b.setAttribute("aria-pressed", b === boton));
        });
    });

    // lee el JSON; si falla, igual se muestran las publicaciones y tableros propios
    fetch("data/publicaciones.json")
        .then((r) => r.json())
        .then((datos) => {
            datos.categorias.forEach((cat) => {
                nombres[cat.id] = cat.nombre;
                cat.subcategorias.forEach((sub) => {
                    sub.publicaciones.forEach((p) => publicaciones.push({ ...p, categoria: cat.id }));
                });
            });
        })
        .catch(() => console.error("No se pudo leer data/publicaciones.json"))
        .finally(mostrar);
}



// ========== PÁGINA CUENTA ==========
if (document.getElementById("cuenta")) {
    const formCuenta = document.getElementById("form-cuenta");
    const archivoFoto = document.getElementById("archivo-foto");
    const fotoPerfil = document.getElementById("foto-perfil");
    const nombre = document.getElementById("nombre");
    const descripcion = document.getElementById("descripcion");
    const estadoSesion = document.getElementById("estado-sesion");
    const botonSesion = document.getElementById("boton-sesion");
    const mensaje = document.getElementById("mensaje");
    let foto = "";                          // la foto en texto (base64), lista para guardar

    // muestra la foto elegida, o el ícono si todavía no hay
    function mostrarFoto() {
        if (!foto) {
            fotoPerfil.innerHTML = '<i class="ph ph-user"></i>';
            return;
        }
        const imagen = document.createElement("img");
        imagen.src = foto;
        imagen.alt = "Foto de perfil";
        fotoPerfil.replaceChildren(imagen);
    }

    // recorta la imagen a un cuadrado y la achica, para que quepa en el navegador
    function reducirFoto(archivo, lado, alTerminar) {
        const lector = new FileReader();
        lector.onload = () => {
            const imagen = new Image();
            imagen.onload = () => {
                const lienzo = document.createElement("canvas");
                lienzo.width = lienzo.height = lado;
                const corte = Math.min(imagen.width, imagen.height);
                lienzo.getContext("2d").drawImage(
                    imagen,
                    (imagen.width - corte) / 2, (imagen.height - corte) / 2, corte, corte,
                    0, 0, lado, lado
                );
                alTerminar(lienzo.toDataURL("image/jpeg", 0.8));
            };
            imagen.src = lector.result;
        };
        lector.readAsDataURL(archivo);
    }

    // el texto y el botón cambian según haya o no una sesión iniciada
    function pintarSesion() {
        const cuenta = leerObjeto("sesion").cuenta;
        estadoSesion.textContent = cuenta ? "Sesión iniciada como " + cuenta : "No has iniciado sesión.";
        botonSesion.textContent = cuenta ? "Cerrar sesión" : "Iniciar sesión";
    }

    archivoFoto.addEventListener("change", () => {
        if (!archivoFoto.files[0]) return;
        reducirFoto(archivoFoto.files[0], 400, (resultado) => {
            foto = resultado;
            mostrarFoto();
            mensaje.textContent = "";
        });
    });

    // guardar nombre, descripción y foto
    formCuenta.addEventListener("submit", (e) => {
        e.preventDefault();
        guardarLista("cuenta", {
            nombre: nombre.value.trim(),
            descripcion: descripcion.value.trim(),
            foto: foto
        });
        mensaje.textContent = "Cambios guardados.";
    });

    // sin sesión el botón sigue al enlace; con sesión, la cierra
    botonSesion.addEventListener("click", (e) => {
        if (!leerObjeto("sesion").cuenta) return;
        e.preventDefault();
        localStorage.removeItem("skatefix-sesion");
        pintarSesion();
    });

    // al abrir la página, carga lo que se guardó
    const datos = leerObjeto("cuenta");
    nombre.value = datos.nombre || "";
    descripcion.value = datos.descripcion || "";
    foto = datos.foto || "";
    mostrarFoto();
    pintarSesion();
}



// ========== PÁGINA INICIAR SESIÓN ==========
if (document.getElementById("login")) {
    const formLogin = document.getElementById("form-login");
    const usuario = document.getElementById("usuario");
    const mensaje = document.getElementById("mensaje");

    // simulación: solo se guarda el nombre de la cuenta, nunca la contraseña
    formLogin.addEventListener("submit", (e) => {
        e.preventDefault();
        if (usuario.value.trim() === "") {
            mensaje.textContent = "Escribe tu cuenta.";
            return;
        }
        guardarLista("sesion", { cuenta: usuario.value.trim() });
        location.href = "cuenta.html";      // vuelve a Cuenta, que ahora dice "Cerrar sesión"
    });
}