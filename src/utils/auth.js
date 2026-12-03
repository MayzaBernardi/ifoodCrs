import jwt from 'jsonwebtoken';
import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/index.js';

// Lê o header Authorization ("Bearer <token>") e devolve o payload do JWT.
// Retorna null se não houver token; lança erro se o token for inválido/expirado.
export const lerToken = (req) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;

    const token = authHeader.split(' ')[1];
    if (!token) return null;

    const payload = jwt.verify(token, process.env.SECRET_KEY);
    return payload?.idUsuario ? payload : null;
};

// Verifica (sem diferenciar maiúsculas/minúsculas) se a pessoa tem algum dos papéis.
export const possuiPapel = async (idPessoa, papeis) => {
    const resultado = await sequelize.query(
        `SELECT papel FROM perfis_usuario
         WHERE id_pessoa = :idPessoa AND LOWER(papel) IN (:papeis)`,
        {
            replacements: { idPessoa, papeis: papeis.map(p => p.toLowerCase()) },
            type: QueryTypes.SELECT
        }
    );
    return resultado.length > 0;
};

export const respostaNaoAutenticado = (res, message = 'Acesso negado! Token não fornecido ou inválido.', data = []) =>
    res.status(401).send({ type: 'error', message, data });

export const respostaProibido = (res, message) =>
    res.status(403).send({ type: 'error', message, data: [] });
