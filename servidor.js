// servidor.js - API Torneo Gaming con MongoDB
const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// Middleware
app.use(express.json());

// URL de conexión a MongoDB Atlas
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || 'torneo';
// Conectar a MongoDB
const conectarDB = async () => {
    try {
        if (!MONGODB_URI) {
            throw new Error('MONGODB_URI no está definido. Configura tu archivo .env');
        }
        await mongoose.connect(MONGODB_URI, { dbName: MONGODB_DB });
        console.log('🍃 MongoDB conectado exitosamente');
    } catch (error) {
        console.error('Error conectando MongoDB:', error.message);
        process.exit(1);
    }
};

conectarDB();

// Importar modelo
const Jugador = require('./models/jugador');

// RUTAS

// GET - Obtener todos los jugadores con filtros
app.get('/jugadores', async (req, res) => {
    try {
        const { limite, juego, nivel, pais, buscar } = req.query;

        let filtro = {};

        if (juego) filtro.juego = new RegExp(juego, 'i');
        if (nivel) filtro.nivel = nivel;
        if (pais) filtro.pais = new RegExp(pais, 'i');
        if (buscar) filtro.nickname = new RegExp(buscar, 'i');

        let query = Jugador.find(filtro);

        if (limite) query = query.limit(parseInt(limite));

        const jugadores = await query.exec();
        const total = await Jugador.countDocuments(filtro);

        res.json({
            total,
            resultados: jugadores.length,
            jugadores
        });

    } catch (error) {
        console.error('Error obteniendo jugadores:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET - Obtener jugador por ID
app.get('/jugador/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID no válido' });
        }

        const jugador = await Jugador.findById(id);

        if (!jugador) {
            return res.status(404).json({ error: 'Jugador no encontrado' });
        }

        res.json(jugador);

    } catch (error) {
        console.error('Error obteniendo jugador:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST - Registrar nuevo jugador
app.post('/jugadores', async (req, res, next) => {
    try {
        const { nickname, juego, nivel, pais } = req.body;

        const nuevoJugador = new Jugador({
            nickname,
            juego,
            nivel,
            pais
        });

        const jugadorGuardado = await nuevoJugador.save();

        res.status(201).json({
            mensaje: '¡Jugador registrado exitosamente en el torneo!',
            jugador: jugadorGuardado
        });

    } catch (error) {
        next(error);
    }
});

// PUT - Actualizar jugador
app.put('/jugador/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        const { nickname, juego, nivel, pais } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID no válido' });
        }

        const jugadorActualizado = await Jugador.findByIdAndUpdate(
            id,
            { nickname, juego, nivel, pais },
            { new: true, runValidators: true }
        );

        if (!jugadorActualizado) {
            return res.status(404).json({ error: 'Jugador no encontrado' });
        }

        res.json({
            mensaje: 'Información del jugador actualizada exitosamente',
            jugador: jugadorActualizado
        });

    } catch (error) {
        next(error);
    }
});

// DELETE - Eliminar jugador permanentemente
app.delete('/jugador/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID no válido' });
        }

        const jugadorEliminado = await Jugador.findByIdAndDelete(id);

        if (!jugadorEliminado) {
            return res.status(404).json({ error: 'Jugador no encontrado' });
        }

        const participantesRestantes = await Jugador.countDocuments();

        res.json({
            mensaje: 'Jugador eliminado permanentemente del torneo',
            jugador: {
                id: jugadorEliminado._id,
                nickname: jugadorEliminado.nickname,
                fechaEliminacion: new Date()
            },
            participantesRestantes: participantesRestantes
        });

    } catch (error) {
        console.error('Error eliminando jugador:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Middleware para errores de MongoDB (debe ir después de las rutas)
app.use((error, req, res, next) => {
    if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(err => err.message);
        return res.status(400).json({ error: errors });
    }
    if (error.code === 11000) {
        return res.status(409).json({ error: 'Ese nickname ya está registrado' });
    }
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`🏆 API Torneo Gaming funcionando en puerto ${PORT}. ¡Disfruta!`);
});