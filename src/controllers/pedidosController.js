import pedidos from "../models/PedidosModel.js";
import pessoas from "../models/PessoasModel.js";
import cupons from "../models/CuponsModel.js";
import entregadores from "../models/EntregadoresModel.js";
import pagamentos from "../models/PagamentosModel.js";
import enderecos from "../models/EnderecosModel.js";
import status from "../models/StatusModel.js";
import TipoPagamento from "../models/TipoPagamentoModel.js";
import cardapios from "../models/CardapiosModel.js";
import Carrinhos from "../models/CarrinhosModel.js";
import { sequelize } from "../config/index.js";

const get = async (req, res) => {
    try {
        const data = await pedidos.findAll({
            order: [['id', 'ASC']] 
        });
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

const create = async (req, res) => {
    try {
        const { observacao, id_pessoas, id_cupons, id_entregadores, id_pagamento, id_enderecos, data_pedido, id_status } = req.body;
        const novoPedido = await pedidos.create({
            observacao,
            id_pessoas,
            id_cupons,
            id_entregadores,
            id_pagamento,
            id_enderecos,
            data_pedido,
            id_status
        });
        res.status(201).json(novoPedido);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

const getById = async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(id)) {
            return res.status(400).json({ error: 'O id deve ser um número!' });
        }
        const pedido = await pedidos.findByPk(id);
        if (!pedido) {
            return res.status(404).json({ error: 'Pedido não encontrado!' });
        }
        res.status(200).json(pedido);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

const getByPessoaId = async (req, res) => {
    try {
        const { id_pessoas } = req.params;

        if (isNaN(id_pessoas)) {
            return res.status(400).json({ error: 'O id_pessoas deve ser um número!' });
        }

        const listaPedidos = await pedidos.findAll({
            where: { id_pessoas },
            include: [
                { 
                    model: status, 
                    as: 'status_pedido' 
                },
                { 
                    model: pagamentos, 
                    as: 'pagamento_pedido',
                    include: [{ 
                        model: TipoPagamento, 
                        as: 'tipoPagamento' // DEVE ser igual ao 'as' que você definiu no model Pagamentos
                    }]
                },
                { 
                    model: Carrinhos, 
                    as: 'itens_sacola',
                    include: [{ 
                        model: cardapios, 
                        as: 'produto' 
                    }] 
                }
            ],
            order: [['id', 'DESC']]
        });

        if (!listaPedidos || listaPedidos.length === 0) {
            return res.status(404).json({ error: 'Nenhum pedido encontrado!' });
        }

        return res.status(200).json(listaPedidos);

    } catch (error) {
        console.error("Erro no controller:", error);
        return res.status(500).json({ error: error.message });
    }
}

const getDisponiveisParaEntrega = async (req, res) => {
    try {
        const pedidosDisponiveis = await pedidos.findAll({ 
            where: { 
                id_status: 2, 
                id_entregadores: null 
            } 
        });

        if (!pedidosDisponiveis || pedidosDisponiveis.length === 0) {
            return res.status(404).json({ 
                type: 'error',
                message: 'Nenhum pedido disponível para entrega no momento.',
                data: []
            });
        }

        return res.status(200).json({
            type: 'success',
            message: 'Pedidos disponíveis encontrados com sucesso!',
            data: pedidosDisponiveis
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).json({ 
            type: 'error',
            message: 'Ops! Ocorreu um erro ao buscar os pedidos para entrega.',
            data: error.message 
        });
    }
}

const update = async (req, res) => {
    try {
        const { id } = req.params;
        const { id_pessoas, id_cupons, id_entregadores, id_pagamento, id_enderecos, id_status } = req.body;
        if (isNaN(id)) {
            return res.status(400).json({ error: 'O id deve ser um número!' });
        }
        const pedidoExistente = await pedidos.findByPk(id);
        if (!pedidoExistente) {
            return res.status(404).json({ error: 'Pedido não encontrado!' });
        }
        await pedidos.update(
            { id_pessoas, id_cupons, id_entregadores, id_pagamento, id_enderecos, id_status },
            { where: { id } }
        );
        const updatedPedido = await pedidos.findByPk(id);
        res.status(200).json(updatedPedido);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

const destroy = async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(id)) {
            return res.status(400).json({ error: 'O id deve ser um número!' });
        }
        const deletado = await pedidos.destroy({ where: { id } });
        if (!deletado) {
            return res.status(404).json({ error: 'Pedido não encontrado!' });
        }
        res.status(200).json({ message: 'Pedido deletado com sucesso!' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

const finalizarPedido = async (req, res) => {
    try {
        const { id } = req.params;

        if (isNaN(id)) {
            return res.status(400).json({ error: 'O id deve ser um número!' });
        }

        const pedido = await pedidos.findByPk(id);
        
        if (!pedido) {
            return res.status(404).json({ error: 'Pedido não encontrado!' });
        }

        if (pedido.id_status !== 2 && pedido.id_status !== 4) {
            return res.status(400).json({ error: 'O pedido deve estar com status "Em preparo" ou "Saiu para entrega" para ser finalizado!' });
        }

        const pagamento = await pagamentos.findByPk(pedido.id_pagamento);
        
        if (!pagamento) {
            return res.status(404).json({ error: 'Pagamento não encontrado! Revise o pagamento do pedido' });
        }

        await pedidos.update(
            { id_status: 3 }, 
            { where: { id } }
        );

        const pedidoFinalizado = await pedidos.findByPk(id);

        return res.status(200).json({
            type: 'success',
            message: 'Pedido finalizado com sucesso!',
            data: {
                pedido: pedidoFinalizado,
                pagamento: pagamento
            }
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).json({ error: error.message });
    }
}


// Pedidos que contêm pratos do restaurante, já no formato da tela do gestor.
const getByRestaurante = async (req, res) => {
    try {
        const { id_restaurantes } = req.params;

        if (isNaN(id_restaurantes)) {
            return res.status(400).json({ type: 'error', message: 'O id do restaurante deve ser um número!' });
        }

        const listaPedidos = await pedidos.findAll({
            include: [
                { model: pessoas, as: 'pessoa', attributes: ['id', 'nome'] },
                { model: status, as: 'status_pedido' },
                {
                    model: Carrinhos,
                    as: 'itens_sacola',
                    required: true,
                    include: [{
                        model: cardapios,
                        as: 'produto',
                        required: true,
                        where: { id_restaurantes }
                    }]
                }
            ],
            order: [['id', 'DESC']]
        });

        const data = listaPedidos.map((pedido) => ({
            id: pedido.id,
            nome_cliente: pedido.pessoa?.nome ?? null,
            data_pedido: pedido.data_pedido,
            observacao: pedido.observacao,
            id_status: pedido.id_status,
            status: pedido.status_pedido?.situacao ?? null,
            valor_total: pedido.itens_sacola.reduce((acc, item) => acc + Number(item.valor_individual || 0), 0),
            itens: pedido.itens_sacola.map((item) => ({
                id_cardapios: item.id_cardapios,
                nome_prato: item.produto?.nome_prato,
                valor_individual: item.valor_individual
            }))
        }));

        return res.status(200).json({ type: 'success', message: 'Pedidos do restaurante listados!', data });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ type: 'error', message: error.message });
    }
}

const checkout = async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        // A pessoa vem do token, nunca do corpo da requisição
        const id_pessoas = req.user.idUsuario;
        const { id_enderecos, id_pagamento, observacao, itens_sacola } = req.body;

        if (!id_enderecos || !id_pagamento || !Array.isArray(itens_sacola) || itens_sacola.length === 0) {
            await transaction.rollback();
            return res.status(400).json({
                type: 'error',
                message: 'Faltam dados para finalizar o pedido (endereço, pagamento ou itens)!'
            });
        }

        // O valor vem do cardápio, não do cliente
        const idsCardapio = [...new Set(itens_sacola.map(item => item.id_cardapios))];
        const produtos = await cardapios.findAll({ where: { id: idsCardapio }, transaction });
        const precoPorId = new Map(produtos.map(p => [p.id, p.preco]));

        if (idsCardapio.some(id => !precoPorId.has(id))) {
            await transaction.rollback();
            return res.status(400).json({
                type: 'error',
                message: 'Um ou mais itens do cardápio não existem!'
            });
        }

        const novoPedido = await pedidos.create({
            id_pessoas,
            id_enderecos,
            id_pagamento,
            observacao: observacao || 'Sem observações',
            data_pedido: new Date(),
            id_status: 1,
            id_cupons: null,
            id_entregadores: null
        }, { transaction });

        await Carrinhos.bulkCreate(
            itens_sacola.map(item => ({
                id_pedidos: novoPedido.id,
                id_cardapios: item.id_cardapios,
                valor_individual: precoPorId.get(item.id_cardapios)
            })),
            { transaction }
        );

        await transaction.commit();

        return res.status(201).json({
            type: 'success',
            message: 'Pedido realizado com sucesso! A cozinha já está preparando.',
            data: { numero_pedido: novoPedido.id }
        });

    } catch (error) {
        await transaction.rollback();
        console.error("Erro no Checkout:", error.message);
        return res.status(500).json({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao processar seu pedido.',
            error: error.message
        });
    }
}

export default { get, create, getById, getByPessoaId, getByRestaurante, update, destroy, getDisponiveisParaEntrega, finalizarPedido, checkout };
