import { possuiPapel, respostaProibido } from '../utils/auth.js';

// Deve ser usado depois de verifyToken. Permite o acesso se o id da rota
// (req.params[param]) for do próprio usuário logado, ou se ele for admin.
const verifyDonoOuAdmin = (param = 'id') => async (req, res, next) => {
    try {
        if (String(req.params[param]) === String(req.user.idUsuario)) {
            return next();
        }

        if (await possuiPapel(req.user.idUsuario, ['admin'])) {
            return next();
        }

        return respostaProibido(res, 'Acesso restrito! Você só pode acessar os seus próprios dados.');
    } catch (error) {
        return res.status(500).send({ type: 'error', message: 'Erro ao verificar permissão.', data: error.message });
    }
};

export default verifyDonoOuAdmin;
