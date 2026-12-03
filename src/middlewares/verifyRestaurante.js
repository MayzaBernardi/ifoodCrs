import { lerToken, possuiPapel, respostaNaoAutenticado, respostaProibido } from '../utils/auth.js';

const verifyRestaurante = async (req, res, next) => {
    try {
        const usuario = lerToken(req);

        if (!usuario) {
            return respostaNaoAutenticado(res);
        }

        if (!(await possuiPapel(usuario.idUsuario, ['restaurante']))) {
            return respostaProibido(res, 'Acesso restrito! Exclusivo para restaurantes.');
        }

        req.user = usuario;
        return next();

    } catch (error) {
        return respostaNaoAutenticado(res, 'Ops! Token inválido ou expirado.', error.message);
    }
};

export default verifyRestaurante;
