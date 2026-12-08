import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/index.js';
import { possuiPapel, respostaProibido } from '../utils/auth.js';

// Deve ser usado depois de verifyToken ou verifyRestaurante. Permite o acesso se a
// pessoa logada estiver vinculada (perfis_usuario.id_restaurante) ao restaurante
// da rota (req.params[param], ou req.body[param] em POST), ou se ela for admin.
const verifyDonoRestaurante = (param = 'id_restaurantes') => async (req, res, next) => {
    try {
        const vinculo = await sequelize.query(
            `SELECT 1 FROM perfis_usuario
             WHERE id_pessoa = :idPessoa AND id_restaurante = :idRestaurante
             LIMIT 1`,
            {
                replacements: { idPessoa: req.user.idUsuario, idRestaurante: req.params[param] ?? req.body?.[param] ?? null },
                type: QueryTypes.SELECT
            }
        );

        if (vinculo.length > 0) {
            return next();
        }

        if (await possuiPapel(req.user.idUsuario, ['admin'])) {
            return next();
        }

        return respostaProibido(res, 'Acesso restrito! Você só pode acessar o seu próprio restaurante.');
    } catch (error) {
        return res.status(500).send({ type: 'error', message: 'Erro ao verificar permissão.', data: error.message });
    }
};

export default verifyDonoRestaurante;
