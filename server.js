const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');

const os = require('os');
const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_FILE = path.join(__dirname, 'products-data.json');
const SETTINGS_FILE = path.join(__dirname, 'site-settings.json');

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Serve static files
app.use(express.static(__dirname));

// Utility: get local IPv4 address for LAN logging (prefer private ranges)
function getLocalIp() {
    const nets = os.networkInterfaces();
    const addresses = [];
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            // For Node >= 18, net.family can be a number; handle both formats
            const family = typeof net.family === 'string' ? net.family : (net.family === 4 ? 'IPv4' : 'IPv6');
            if (family === 'IPv4' && !net.internal) {
                addresses.push(net.address);
            }
        }
    }
    const isPrivate = (ip) => ip.startsWith('192.168.') || ip.startsWith('10.') || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip);
    const privateIp = addresses.find(isPrivate);
    return privateIp || addresses[0] || null;
}

// Initialize data file if it doesn't exist
async function initDataFile() {
    try {
        await fs.access(DATA_FILE);
    } catch {
        await fs.writeFile(DATA_FILE, JSON.stringify([]), 'utf8');
        console.log('Created products data file');
    }
}

// Read products from file
async function readProducts() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading products:', error);
        return [];
    }
}

// Write products to file
async function writeProducts(products) {
    try {
        await fs.writeFile(DATA_FILE, JSON.stringify(products, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing products:', error);
        return false;
    }
}

// Read settings from file
async function readSettings() {
    try {
        const data = await fs.readFile(SETTINGS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading settings:', error);
        return { telegramUrl: '' }; // Default value
    }
}

// Write settings to file
async function writeSettings(settings) {
    try {
        await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing settings:', error);
        return false;
    }
}

// API Routes

// Get all products
app.get('/api/products', async (req, res) => {
    try {
        const products = await readProducts();
        res.json({ success: true, products });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Save all products (replace all)
app.post('/api/products', async (req, res) => {
    try {
        const { products } = req.body;
        if (!Array.isArray(products)) {
            return res.status(400).json({ success: false, error: 'Products must be an array' });
        }
        
        const success = await writeProducts(products);
        if (success) {
            res.json({ success: true, message: 'Products saved successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to save products' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Add a single product
app.post('/api/products/add', async (req, res) => {
    try {
        const product = req.body;
        if (!product || !product.id) {
            return res.status(400).json({ success: false, error: 'Invalid product data' });
        }
        
        const products = await readProducts();
        
        // Check if product with same ID exists
        const existingIndex = products.findIndex(p => p.id === product.id);
        if (existingIndex !== -1) {
            return res.status(400).json({ success: false, error: 'Product with this ID already exists' });
        }
        
        products.push(product);
        const success = await writeProducts(products);
        
        if (success) {
            res.json({ success: true, message: 'Product added successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to add product' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update a product
app.put('/api/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updatedProduct = req.body;
        
        const products = await readProducts();
        const index = products.findIndex(p => p.id === id);
        
        if (index === -1) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }
        
        products[index] = { ...products[index], ...updatedProduct, id };
        const success = await writeProducts(products);
        
        if (success) {
            res.json({ success: true, message: 'Product updated successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to update product' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete a product
app.delete('/api/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const products = await readProducts();
        const filteredProducts = products.filter(p => p.id !== id);
        
        if (products.length === filteredProducts.length) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }
        
        const success = await writeProducts(filteredProducts);
        
        if (success) {
            res.json({ success: true, message: 'Product deleted successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to delete product' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Clear all products
app.delete('/api/products', async (req, res) => {
    try {
        const success = await writeProducts([]);
        
        if (success) {
            res.json({ success: true, message: 'All products cleared successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to clear products' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get site settings
app.get('/api/settings', async (req, res) => {
    try {
        const settings = await readSettings();
        res.json({ success: true, settings });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update site settings
app.post('/api/settings', async (req, res) => {
    try {
        const newSettings = req.body;
        const success = await writeSettings(newSettings);
        if (success) {
            res.json({ success: true, message: 'Settings updated successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to update settings' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Server is running' });
});
// Server info for QR and mobile access
app.get('/api/server-info', (req, res) => {
    try {
        const localIp = getLocalIp();
        const url = localIp ? `http://${localIp}:${PORT}` : `http://localhost:${PORT}`;
        res.json({ success: true, ip: localIp, port: PORT, url });
    } catch (error) {
        res.json({ success: true, ip: null, port: PORT, url: `http://localhost:${PORT}` });
    }
});

// Initialize settings file if it doesn't exist
async function initSettingsFile() {
    try {
        await fs.access(SETTINGS_FILE);
    } catch {
        await fs.writeFile(SETTINGS_FILE, JSON.stringify({ telegramUrl: 'https://t.me/default_username' }), 'utf8');
        console.log('Created site settings file');
    }
}

// Start server
async function startServer() {
    await initDataFile();
    await initSettingsFile();
    
    app.listen(PORT, HOST, () => {
        const localIp = getLocalIp();
        console.log('Server is running:');
        console.log(`- Local:    http://localhost:${PORT}`);
        if (localIp) {
            console.log(`- Network:  http://${localIp}:${PORT}`);
        } else {
            console.log('- Network:  (no IPv4 found)');
        }
        console.log(`API endpoints available at http://localhost:${PORT}/api/products`);
    });
}

startServer().catch(console.error);
