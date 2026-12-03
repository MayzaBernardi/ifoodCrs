import express from "express";
import pessoasController from "../controllers/pessoasController.js";
import verifyToken from "../middlewares/verifyToken.js";
import verifyAdmin from "../middlewares/verifyAdmin.js";
import verifyDonoOuAdmin from "../middlewares/verifyDonoOuAdmin.js";

const router = express.Router();

router.post('/pessoas/login', pessoasController.login);
router.post('/pessoas/register', pessoasController.register);

router.post('/pessoas/esqueci-senha', pessoasController.esqueceuSenha);

router.get('/pessoas/get-all', verifyToken, pessoasController.get);

router.get('/pessoas/get-by-id/:id', verifyToken, pessoasController.getById);

router.patch('/pessoas/update/:id', verifyToken, verifyDonoOuAdmin('id'), pessoasController.update);


router.delete('/pessoas/delete/:id', verifyAdmin, pessoasController.destroy);

router.post('/pessoas/:id/perfil', verifyAdmin, pessoasController.delegarPerfil);


export default router;