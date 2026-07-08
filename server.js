const express = require('express');
const path = require('path');
const app = express();

const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(` AegisPen Server is running live!`);
    console.log(` Local URL: http://localhost:${PORT}`);
    console.log(` Environment Port: ${PORT}`);
    console.log(`=========================================`);
});
