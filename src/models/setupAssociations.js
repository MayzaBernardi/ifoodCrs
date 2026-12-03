import Restaurantes from './RestaurantesModel.js';
import ArquivosCardapio from './ArquivosCardapioModel.js';
import Cardapios from './CardapiosModel.js'; 
import Pedidos from './PedidosModel.js';
import Status from './StatusModel.js';
import Pagamentos from './PagamentosModel.js';
import Carrinhos from './CarrinhosModel.js';
import Entregadores from './EntregadoresModel.js';

const setupAssociations = () => {

    Restaurantes.hasMany(ArquivosCardapio, { 
        foreignKey: 'id_restaurantes', 
        as: 'arquivos_cardapios'       
    });
    
    ArquivosCardapio.belongsTo(Restaurantes, { 
        foreignKey: 'id_restaurantes',
        as: 'restaurante'
    });

    
    Cardapios.hasMany(ArquivosCardapio, {
        foreignKey: 'id_cardapios', 
        as: 'arquivos_cardapios' 
    });

    ArquivosCardapio.belongsTo(Cardapios, {
        foreignKey: 'id_cardapios',
        as: 'cardapio'
    });

    Pedidos.belongsTo(Status, { foreignKey: { name: 'id_status', allowNull: true }, as: 'status_pedido', onDelete: 'SET NULL', onUpdate: 'CASCADE' });

    Pedidos.belongsTo(Pagamentos, { foreignKey: { name: 'id_pagamento', allowNull: true }, as: 'pagamento_pedido', onDelete: 'SET NULL', onUpdate: 'CASCADE' });

    Pedidos.belongsTo(Entregadores, { foreignKey: { name: 'id_entregadores', allowNull: true }, as: 'entregador', onDelete: 'SET NULL', onUpdate: 'CASCADE' });

    Pedidos.hasMany(Carrinhos, { foreignKey: 'id_pedidos', as: 'itens_sacola' });

    Carrinhos.belongsTo(Cardapios, { foreignKey: 'id_cardapios', as: 'produto' });

    console.log('✅ Associações do banco de dados configuradas!');
};

export default setupAssociations;