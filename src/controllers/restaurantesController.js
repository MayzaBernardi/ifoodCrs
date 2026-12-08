import sequelize from '../config/index.js';
import { QueryTypes } from 'sequelize';
import Restaurantes from '../models/RestaurantesModel.js';
import pessoas from '../models/PessoasModel.js';
import favoritos from '../models/FavoritosModel.js';
import ArquivosCardapio from '../models/ArquivosCardapioModel.js'; 
import axios from 'axios';
import bcrypt from 'bcryptjs';
import PerfilUsuario from '../models/PerfilUsuarioModel.js';


const get = async (req, res) => {
    try {
        const dados = await Restaurantes.findAll({
            attributes: { exclude: ['senha'] },
            include: [
                {
                    model: ArquivosCardapio,
                    as: 'arquivos_cardapios', 
                    attributes: ['caminho_arquivo', 'tipo_arquivo'] 
                }
            ]
        });

        return res.status(200).send({
            type: 'success',
            message: 'Restaurantes listados com sucesso!',
            data: dados,
        });

    } catch(error) {
        console.error("Erro no get de restaurantes:", error.message);
        res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro ao buscar os restaurantes.',
            data: error.message,
        });
    }
}

const getById = async (req, res) => {
    try {
        const { id } = req.params;

        if (isNaN(id)) {
            return res.status(400).send({
                type: 'error',
                message: 'O id deve ser um número!',
                data: null,
            });
        }

        const restaurante = await Restaurantes.findByPk(id);

        if (!restaurante) {
            return res.status(404).send({
                type: 'error',
                message: 'Restaurante não encontrado!',
                data: null,
            });
        }

        return res.status(200).send({
            type: 'success',
            message: 'Restaurante encontrado com sucesso!',
            data: restaurante,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao buscar o restaurante.',
            data: error.message,
        });
    }
}


const getByHorarioAndFavoritadoRaw = async (req, res) => {
    try {
        const { horario_atendimento, id_pessoas } = req.query;

        if (!id_pessoas || isNaN(id_pessoas)) {
            return res.status(400).send({
                type: 'error',
                message: 'O id_pessoas deve ser um número e é obrigatório para verificar os favoritos!',
                data: null,
            });
        }

        if (!horario_atendimento) {
            return res.status(400).send({
                type: 'error',
                message: 'O campo horario_atendimento é obrigatório para buscar os restaurantes abertos!',
                data: null,
            });
        }
    
        const querySQL = `
            SELECT 
                r.*, 
                CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END AS is_favorito
            FROM restaurantes r
            LEFT JOIN favoritos f 
                ON r.id = f.id_restaurantes 
                ${id_pessoas ? 'AND f.id_pessoas = :id_pessoas' : ''}
            WHERE r.horario_atendimento = :horario_atendimento
            ORDER BY is_favorito DESC, r.nome_restaurante ASC;
        `;
        
        const restaurantes = await sequelize.query(querySQL, {
            replacements: { 
                horario_atendimento: horario_atendimento,
                ...(id_pessoas && { id_pessoas }) 
            }, 
            type: QueryTypes.SELECT 
        });

        if (!restaurantes || restaurantes.length === 0) {
            return res.status(404).send({
                type: 'error',
                message: 'Nenhum restaurante aberto encontrado para este horário.',
                data: [],
            });
        }

        return res.status(200).send({
            type: 'success',
            message: 'Restaurantes listados com sucesso!',
            data: restaurantes,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno na consulta.',
            data: error.message,
        });
    }
};

const create = async (req, res) => {
    try {
        const { nome_restaurante, cnpj, horario_atendimento, tempo_entrega, senha, email } = req.body;

        if (!nome_restaurante || !cnpj || !horario_atendimento || !tempo_entrega || !senha || !email) {
            return res.status(400).send({
                type: 'error',
                message: 'Todos os campos são obrigatórios (nome_restaurante, cnpj, horario_atendimento, tempo_entrega, senha, email)!',
                data: null,
            });
        }

        const saltRounds = 10;
        const senhaHash = await bcrypt.hash(senha, saltRounds);

        const novoRestaurante = await Restaurantes.create({ 
            nome_restaurante, 
            cnpj, 
            horario_atendimento, 
            tempo_entrega, 
            senha: senhaHash, 
            email 
        });

        // Vincula a pessoa logada como responsável pelo restaurante
        await PerfilUsuario.create({
            papel: 'restaurante',
            id_pessoa: req.user.idUsuario,
            id_restaurante: novoRestaurante.id
        });

        const dados = novoRestaurante.toJSON();
        delete dados.senha;

        return res.status(201).send({
            type: 'success',
            message: 'Restaurante criado com sucesso!',
            data: dados,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao criar o restaurante.',
            data: error.message,
        });
    }
};  

const update = async (req, res) => {
    try {
        const { id } = req.params;
        const { nome_restaurante, cnpj, horario_atendimento, tempo_entrega, senha, email } = req.body;

        if (isNaN(id)) {
            return res.status(400).send({
                type: 'error',
                message: 'O id deve ser um número!',
                data: null,
            });
        }

        const restaurante = await Restaurantes.findByPk(id);

        if (!restaurante) {
            return res.status(404).send({
                type: 'error',
                message: 'Restaurante não encontrado!',
                data: null,
            });
        }

        
        restaurante.nome_restaurante = nome_restaurante || restaurante.nome_restaurante;
        restaurante.cnpj = cnpj || restaurante.cnpj;
        restaurante.horario_atendimento = horario_atendimento || restaurante.horario_atendimento;
        restaurante.tempo_entrega = tempo_entrega || restaurante.tempo_entrega;
        restaurante.senha = senha || restaurante.senha;
        restaurante.email = email || restaurante.email;

        await restaurante.save();

        return res.status(200).send({
            type: 'success',
            message: 'Restaurante atualizado com sucesso!',
            data: restaurante,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao atualizar o restaurante.',
            data: error.message,
        });
    }
};

const destroy = async (req, res) => {
    try {
        const { id } = req.params;

        if (isNaN(id)) {
            return res.status(400).send({
                type: 'error',
                message: 'O id deve ser um número!',
                data: null,
            });
        }

        const restaurante = await Restaurantes.findByPk(id);

        if (!restaurante) {
            return res.status(404).send({
                type: 'error',
                message: 'Restaurante não encontrado!',
                data: null,
            });
        }

        await restaurante.destroy();

        return res.status(200).send({
            type: 'success',
            message: 'Restaurante deletado com sucesso!',
            data: null,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao deletar o restaurante.',
            data: error.message,
        });
    }
};


const postRestaurantesProximos = async (req, res) => {
    try {
        const { latitude, longitude } = req.body;

        if(!latitude || !longitude){
            return res.status(400).send({
                type: 'error', 
                message: 'Ops! precisamos que nos forneça sua localização (latitude e longitude)',
                data: error.message
            });
        }

        const corpoRequisicao = {
            includedTypes: ["restaurant"],
            maxResultCount: 10,
            locationRestriction: {
                circle: {
                    center: {
                        latitude: parseFloat(latitude),
                        longitude: parseFloat(longitude)
                    },
                    radius: 2000.0 
                }
            }
        };

        const respostaGoogle = await axios.post(
            'https://places.googleapis.com/v1/places:searchNearby', corpoRequisicao, 
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Goog-Api-Key': process.env.GOOGLE_API_KEY,
                        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress'
                    }

                }
            );

    return res.status(200).send({
        type: 'success',
        message: 'Restaurantes próximos buscados com sucesso!',
        data: respostaGoogle.data.places || []
    });

    } catch (error) {
        console.error("Erro na API do Google:", error.response?.data || error.message);

        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno na API do Google ao buscar os restaurantes.',
            data: error.message,
        });
    }
}



export default {
    get,
    getById,
    getByHorarioAndFavoritadoRaw,
    create,
    update,
    destroy,
    postRestaurantesProximos
};