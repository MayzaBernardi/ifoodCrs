import express from "express";
import enderecosController from "../controllers/enderecosController.js";
import restaurantesController from "../controllers/restaurantesController.js";
import verifyToken from "../middlewares/verifyToken.js";
import verifyRestaurante from "../middlewares/verifyRestaurante.js";
import verifyAdmin from "../middlewares/verifyAdmin.js";
import verifyDonoOuAdmin from "../middlewares/verifyDonoOuAdmin.js";

const router = express.Router();

router.get('/enderecos', verifyAdmin, enderecosController.get);
router.get('/enderecos/restaurantes', verifyToken, enderecosController.getRestaurantes); 

router.get('/enderecos/pessoa/:id_pessoas', verifyToken, verifyDonoOuAdmin('id_pessoas'), enderecosController.getByPessoa);
router.get('/enderecos/:id', verifyToken, enderecosController.getById);
router.get('/enderecos/restaurante/:id_restaurantes', verifyToken, enderecosController.getByRestaurante);

router.post('/enderecos/restaurante', verifyAdmin, enderecosController.createRestauranteEndereco);
router.post('/enderecos/pessoa', verifyToken, enderecosController.createEnderecoPessoa);

router.put('/enderecos/:id', verifyRestaurante,enderecosController.update);
router.delete('/enderecos/:id', verifyToken, enderecosController.destroy);

export default router;