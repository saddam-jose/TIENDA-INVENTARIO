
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

const productImageInput = document.getElementById("productImage");
const imagePreview = document.getElementById("imagePreview");
const imageStatus = document.getElementById("imageStatus");


// ======================================
// 2. BASE DE DATOS LOCAL
// ======================================

let products = [];

try {
    products = JSON.parse(
        localStorage.getItem("miTiendaProductos") || "[]"
    );

    if (!Array.isArray(products)) {
        products = [];
    }

} catch (error) {
    console.error("Error al cargar productos:", error);
    products = [];
}


function saveProducts() {

    try {
        localStorage.setItem(
            "miTiendaProductos",
            JSON.stringify(products)
        );

        return true;

    } catch (error) {

        console.error(error);

        alert(
            "No se pudieron guardar los productos. " +
            "El almacenamiento del navegador podría estar lleno."
        );

        return false;
    }
}


// ======================================
// 3. FOTOGRAFÍAS
// ======================================

// Aquí se guarda la foto seleccionada o encontrada.

let selectedImage = "";


// Mostrar fotografía en la vista previa.

function showImage(image) {

    selectedImage = image || "";

    if (selectedImage) {

        imagePreview.src = selectedImage;
        imagePreview.classList.remove("hidden");

    } else {

        imagePreview.src = "";
        imagePreview.classList.add("hidden");
    }
}


// Comprimir una fotografía para ocupar menos espacio.

async function compressImage(file) {

    const bitmap = await createImageBitmap(file);

    const maxSize = 600;

    const scale = Math.min(
        1,
        maxSize / Math.max(bitmap.width, bitmap.height)
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext("2d");

    context.drawImage(
        bitmap,
        0,
        0,
        canvas.width,
        canvas.height
    );

    bitmap.close();

    return canvas.toDataURL("image/jpeg", 0.65);
}


// Seleccionar fotografía manualmente.

productImageInput.addEventListener("change", async () => {

    const file = productImageInput.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Selecciona un archivo de imagen.");
        return;
    }

    try {

        imageStatus.textContent =
            "Procesando fotografía...";

        const compressedImage = await compressImage(file);

        showImage(compressedImage);

        imageStatus.textContent =
            "Fotografía seleccionada manualmente.";

    } catch (error) {

        console.error(error);

        alert("No se pudo procesar la fotografía.");

        imageStatus.textContent =
            "Intenta seleccionar otra fotografía.";
    }
});


// ======================================
// 4. BUSCAR PRODUCTO AUTOMÁTICAMENTE
// ======================================

async function lookupProduct(barcode) {

    if (!/^\d{8,14}$/.test(barcode)) {
        return;
    }

    imageStatus.textContent =
        "Buscando producto en el catálogo...";

    try {

        const url =
            `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Error en la consulta.");
        }

        const data = await response.json();

        if (data.status !== 1 || !data.product) {

            imageStatus.textContent =
                "Producto no encontrado. Puedes registrarlo manualmente.";

            return;
        }

        const product = data.product;

        // Completar el nombre si está vacío.

        if (
            !productName.value.trim() &&
            product.product_name
        ) {
            productName.value = product.product_name;
        }

        // Buscar fotografía.

        const image =
            product.image_front_url ||
            product.image_url ||
            "";

        // No reemplazar una foto elegida manualmente.

        if (!selectedImage && image) {

            showImage(image);

            imageStatus.textContent =
                "Fotografía encontrada automáticamente.";

        } else if (!image && !selectedImage) {

            imageStatus.textContent =
                "Producto encontrado, pero no tiene fotografía.";

        }

    } catch (error) {

        console.error("Error al buscar producto:", error);

        imageStatus.textContent =
            "No se pudo realizar la búsqueda. Puedes agregar una foto manualmente.";
    }
}


// Buscar cuando se introduce o modifica un código.

productBarcode.addEventListener("change", () => {

    lookupProduct(productBarcode.value.trim());

});


// ======================================
// 5. MOSTRAR PRODUCTOS
// ======================================

function renderProducts() {

    const search = searchInput.value
        .trim()
        .toLowerCase();

    const filteredProducts = products.filter(product => {

        const name = String(product.name || "").toLowerCase();

        const barcode = String(product.barcode || "").toLowerCase();

        return (
            name.includes(search) ||
            barcode.includes(search)
        );
    });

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

            ${
                product.image
                ? `
                    <img
                        src="${escapeHTML(product.image)}"
                        alt="${escapeHTML(product.name)}"
                        class="product-photo"
                    >
                `
                : ""
            }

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


// Evitar interpretar nombres como código HTML.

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
// 6. AGREGAR PRODUCTOS
// ======================================

function openNewProduct(barcode = "") {

    productForm.reset();

    productId.value = "";

    showImage("");

    productImageInput.value = "";

    imageStatus.textContent =
        "La fotografía se buscará automáticamente por código de barras.";

    productBarcode.value =
        /^\d{8,14}$/.test(barcode) ? barcode : "";

    document.getElementById("formTitle").textContent =
        "Nuevo producto";

    formSection.classList.remove("hidden");

    productName.focus();

    formSection.scrollIntoView({
        behavior: "smooth"
    });

    // Buscar automáticamente si ya tenemos un código.

    if (productBarcode.value) {
        lookupProduct(productBarcode.value);
    }
}


addButton.addEventListener("click", () => {

    openNewProduct();

});


// ======================================
// 7. GUARDAR PRODUCTOS
// ======================================

productForm.addEventListener("submit", event => {

    event.preventDefault();

    const id = productId.value;

    const name = productName.value.trim();

    const barcode = productBarcode.value.trim();

    const price = Number(productPrice.value);

    const presentation = productPresentation.value.trim();

    if (
        !name ||
        productPrice.value.trim() === "" ||
        !Number.isFinite(price) ||
        price < 0
    ) {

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

    const previousProducts = [...products];

    if (id) {

        // Actualizar producto existente.

        products = products.map(product =>

            product.id === id
                ? {
                    ...product,
                    name,
                    barcode,
                    price,
                    presentation,
                    image: selectedImage
                }
                : product

        );

    } else {

        // Crear producto nuevo.

        products.push({

            id: crypto.randomUUID(),

            name,
            barcode,
            price,
            presentation,
            image: selectedImage

        });

    }

    if (!saveProducts()) {

        products = previousProducts;

        return;
    }

    productForm.reset();

    showImage("");

    formSection.classList.add("hidden");

    renderProducts();

    alert("Producto guardado correctamente.");

});


// ======================================
// 8. EDITAR PRODUCTOS
// ======================================

function editProduct(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    productId.value = product.id;

    productName.value = product.name;

    productBarcode.value = product.barcode || "";

    productPrice.value = product.price;

    productPresentation.value = product.presentation || "";

    productImageInput.value = "";

    showImage(product.image || "");

    imageStatus.textContent = product.image
        ? "Fotografía del producto. Puedes cambiarla."
        : "Este producto todavía no tiene fotografía.";

    document.getElementById("formTitle").textContent =
        "Editar producto";

    formSection.classList.remove("hidden");

    formSection.scrollIntoView({
        behavior: "smooth"
    });

}


// ======================================
// 9. ELIMINAR PRODUCTOS
// ======================================

function deleteProduct(id) {

    const product = products.find(p => p.id === id);

    if (!product) return;

    const confirmDelete = confirm(
        `¿Eliminar ${product.name}?`
    );

    if (!confirmDelete) return;

    const previousProducts = [...products];

    products = products.filter(product =>
        product.id !== id
    );

    if (!saveProducts()) {

        products = previousProducts;

        return;
    }

    renderProducts();

}


// ======================================
// 10. BUSCADOR
// ======================================

searchInput.addEventListener("input", renderProducts);

searchInput.addEventListener("keydown", event => {

    // Los lectores USB suelen enviar Enter.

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
// 11. CANCELAR FORMULARIO
// ======================================

cancelButton.addEventListener("click", () => {

    productForm.reset();

    showImage("");

    formSection.classList.add("hidden");

});


// ======================================
// 12. ESCÁNER CON CÁMARA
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

    if (!navigator.mediaDevices?.getUserMedia) {

        alert(
            "La cámara requiere HTTPS o localhost."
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

        cameraStream = await navigator.mediaDevices.getUserMedia({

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
// 13. PROCESAR CÓDIGO ESCANEADO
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
// 14. CERRAR ESCÁNER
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


// ======================================
// 15. BOTONES DEL ESCÁNER
// ======================================

scanButton.addEventListener("click", startScanner);

stopScanButton.addEventListener("click", stopScanner);


// ======================================
// 16. INICIAR APLICACIÓN
// ======================================

renderProducts();

