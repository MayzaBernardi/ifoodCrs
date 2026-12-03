import Pessoas from '../models/PessoasModel.js';
import { lerToken, respostaNaoAutenticado } from '../utils/auth.js';

const verifyToken = async (req, res, next) => {
    try {
        const usuario = lerToken(req);

        if (!usuario) {
            return respostaNaoAutenticado(res);
        }

        const pessoaExiste = await Pessoas.findByPk(usuario.idUsuario);

        if (!pessoaExiste) {
            return respostaNaoAutenticado(res, 'Usuário não autenticado ou não existe mais!');
        }

        req.user = usuario;
        return next();

    } catch (error) {
        return respostaNaoAutenticado(res, 'Ops! O token é inválido ou expirou.', error.message);
    }
};

export default verifyToken;
