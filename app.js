
// ======================================
// 1. ELEMENTOS HTML
// ======================================

const searchInput = document.getElementById("searchInput");
const productsList = document.getElementById("productsList");
const productForm = document.getElementById("productForm");
const formSection = document.getElementById("formSection");

const addButton = document.getElementById("addButton");
const cancelButton = document.getElementById("cancelButton");

const productId = document.getElementById("productId");
const productName = document.getElementById("productName");
const productBarcode = document.getElementById("productBarcode");
const productPrice = document.getElementById("productPrice");
const productPresentation = document.getElementById("productPresentation");

const productCount = document.getElementById("productCount");

const scanButton = document.getElementById("scanButton");
const stopScanButton = document.getElementById("stopScanButton");
const scannerSection = document.getElementById("scannerSection");
const video = document.getElementById("video");
const scannerStatus = document.getElementById("scannerStatus");


// ======================================
// 2. BASE DE DATOS LOCAL
// ======================================

// Por ahora los productos se guardan
// en el almacenamiento del navegador.

let products = JSON.parse(
    localStorage.getItem("miTiendaProductos") || "[]"
);

function saveProducts() {
    localStorage.setItem(
        "miTiendaProductos",
        JSON.stringify(products)
    );
}


// ======================================
// 3. MOSTRAR PRODUCTOS
// ======================================

function renderProducts() {

    const search = searchInput.value
        .trim()
        .toLowerCase();

    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(search) ||
        (product.barcode || "").toLowerCase().includes(search)
    );

    productCount.textContent =
        `${products.length} productos registrados`;

    productsList.innerHTML = "";

    if (filteredProducts.length === 0) {

        productsList.innerHTML = `
            <div class="empty-message">
                <p>No se encontraron productos.</p>
                ${
                    search
                    ? `<button class="btn btn-primary" id="addSearchedProduct">
                        Registrar este producto
                       </button>`
                    : ""
                }
            </div>
        `;

        const addSearchedProduct =
            document.getElementById("addSearchedProduct");

        if (addSearchedProduct) {
            addSearchedProduct.addEventListener("click", () => {
                openNewProduct(search);
            });
        }

        return;
    }

    filteredProducts.forEach(product => {

        const card = document.createElement("article");
        card.className = "product-card";

        card.innerHTML = `
            <div class="product-info">
                <h3>${escapeHTML(product.name)}</h3>

                <p>
                    ${escapeHTML(product.presentation || "Sin presentación")}
                </p>

                <p>
                    Código: ${escapeHTML(product.barcode || "Sin código")}
                </p>

                <div class="product-price">
                    Bs ${Number(product.price).toFixed(2)}
                </div>
            </div>

            <div class="product-buttons">
                <button class="btn btn-secondary edit-btn">
                    Editar
                </button>

                <button class="btn btn-danger delete-btn">
                    Eliminar
                </button>
            </div>
        `;

        card.querySelector(".edit-btn").addEventListener(
            "click",
            () => editProduct(product.id)
        );

        card.querySelector(".delete-btn").addEventListener(
            "click",
            () => deleteProduct(product.id)
        );

        productsList.appendChild(card);
    });
}


// Evita interpretar los nombres como código HTML.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// ======================================
// 4. AGREGAR PRODUCTOS
// ======================================

function openNewProduct(barcode = "") {

    productForm.reset();

    productId.value = "";
    productBarcode.value = /^\d{8,14}$/.test(barcode)
        ? barcode
        : "";

    document.getElementById("formTitle").textContent =
        "Nuevo producto";

    formSection.classList.remove("hidden");

    productName.focus();

    formSection.scrollIntoView({
        behavior: "smooth"
    });
}

addButton.addEventListener("click", () => {
    openNewProduct();
});


// ======================================
// 5. GUARDAR PRODUCTOS
// ======================================

productForm.addEventListener("submit", event => {

    event.preventDefault();

    const id = productId.value;

    const name = productName.value.trim();
    const barcode = productBarcode.value.trim();
    const price = Number(productPrice.value);
    const presentation = productPresentation.value.trim();

    if (!name || !Number.isFinite(price) || price < 0) {
        alert("Revisa el nombre y el precio.");
        return;
    }

    // Evitar códigos duplicados.
    const duplicate = products.find(product =>
        barcode &&
        product.barcode === barcode &&
        product.id !== id
    );

    if (duplicate) {
        alert("Este código de barras ya está registrado.");
        return;
    }

    if (id) {

        // Actualizar producto existente.
        products = products.map(product =>
            product.id === id
                ? { id, name, barcode, price, presentation }
                : product
        );

    } else {

        // Crear producto nuevo.
        products.push({
            id: crypto.randomUUID(),
            name,
            barcode,
            price,
            presentation
        });
    }

    saveProducts();

    productForm.reset();
    formSection.classList.add("hidden");

    renderProducts();
});


// ======================================
// 6. EDITAR PRODUCTOS
// ======================================

function editProduct(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    productId.value = product.id;
    productName.value = product.name;
    productBarcode.value = product.barcode || "";
    productPrice.value = product.price;
    productPresentation.value = product.presentation || "";

    document.getElementById("formTitle").textContent =
        "Editar producto";

    formSection.classList.remove("hidden");

    formSection.scrollIntoView({
        behavior: "smooth"
    });
}


// ======================================
// 7. ELIMINAR PRODUCTOS
// ======================================

function deleteProduct(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    const confirmDelete = confirm(
        `¿Eliminar ${product.name}?`
    );

    if (!confirmDelete) return;

    products = products.filter(product =>
        product.id !== id
    );

    saveProducts();
    renderProducts();
}


// ======================================
// 8. BUSCADOR
// ======================================

searchInput.addEventListener("input", renderProducts);

searchInput.addEventListener("keydown", event => {

    // Los lectores USB suelen enviar Enter
    // después de escribir el código.

    if (event.key !== "Enter") return;

    const code = searchInput.value.trim();

    const product = products.find(p =>
        p.barcode === code
    );

    if (product) {
        renderProducts();
    } else if (/^\d{8,14}$/.test(code)) {
        openNewProduct(code);
    }
});


// ======================================
// 9. CANCELAR FORMULARIO
// ======================================

cancelButton.addEventListener("click", () => {

    productForm.reset();

    formSection.classList.add("hidden");
});


// ======================================
// 10. ESCÁNER CON CÁMARA
// ======================================

let cameraStream = null;
let barcodeDetector = null;
let scanTimer = null;

async function startScanner() {

    if (!("BarcodeDetector" in window)) {
        alert(
            "Tu navegador no admite el escáner integrado. " +
            "Puedes utilizar un lector USB o Bluetooth."
        );
        return;
    }

    try {

        barcodeDetector = new BarcodeDetector({
            formats: [
                "ean_13",
                "ean_8",
                "upc_a",
                "upc_e"
            ]
        });

        cameraStream = await navigator.mediaDevices
            .getUserMedia({
                video: {
                    facingMode: "environment"
                }
            });

        video.srcObject = cameraStream;

        scannerSection.classList.remove("hidden");

        scannerStatus.textContent =
            "Apunta la cámara al código de barras.";

        await video.play();

        scanFrame();

    } catch (error) {

        console.error(error);

        alert(
            "No se pudo abrir la cámara. " +
            "Comprueba los permisos del navegador."
        );

        stopScanner();
    }
}


async function scanFrame() {

    if (!cameraStream || !barcodeDetector) return;

    try {

        const codes = await barcodeDetector.detect(video);

        if (codes.length > 0) {

            const code = codes[0].rawValue;

            stopScanner();

            handleScannedCode(code);

            return;
        }

    } catch (error) {
        console.error("Error al leer el código:", error);
    }

    scanTimer = setTimeout(scanFrame, 200);
}


// ======================================
// 11. PROCESAR CÓDIGO ESCANEADO
// ======================================

function handleScannedCode(code) {

    searchInput.value = code;

    const product = products.find(p =>
        p.barcode === code
    );

    renderProducts();

    if (product) {

        alert(
            `Producto: ${product.name}\n` +
            `Precio: Bs ${Number(product.price).toFixed(2)}`
        );

    } else {

        const register = confirm(
            "Este producto todavía no está registrado.\n" +
            "¿Quieres agregarlo?"
        );

        if (register) {
            openNewProduct(code);
        }
    }
}


// ======================================
// 12. CERRAR ESCÁNER
// ======================================

function stopScanner() {

    if (scanTimer) {
        clearTimeout(scanTimer);
        scanTimer = null;
    }

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {
            track.stop();
        });

        cameraStream = null;
    }

    video.srcObject = null;

    scannerSection.classList.add("hidden");
}


// BOTONES DEL ESCÁNER

scanButton.addEventListener("click", startScanner);

stopScanButton.addEventListener("click", stopScanner);


// ======================================
// 13. INICIAR APLICACIÓN
// ======================================

renderProducts();
