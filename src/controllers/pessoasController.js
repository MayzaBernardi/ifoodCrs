import Pessoas from '../models/PessoasModel.js';
import PerfilUsuario from '../models/PerfilUsuarioModel.js';
import Restaurantes from '../models/RestaurantesModel.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import enviarEmail from '../utils/sendMail.js';

// Remove campos sensíveis e anexa os perfis (papel + restaurante vinculado).
const montarSessao = async (pessoa) => {
    const dados = pessoa.toJSON();
    delete dados.senha;
    delete dados.token_recuperacao;
    delete dados.token_expiracao;

    const perfis = await PerfilUsuario.findAll({
        where: { id_pessoa: pessoa.id },
        attributes: ['papel', 'id_restaurante'],
        raw: true
    });

    const perfilRestaurante = perfis.find(p => p.papel?.toLowerCase() === 'restaurante');

    return {
        ...dados,
        perfis: perfis.map(p => p.papel?.toLowerCase()),
        id_restaurante: perfilRestaurante?.id_restaurante ?? null
    };
};

const get = async (req, res) => {
    try{

        const dados  = await Pessoas.findAll();

        return res.status(200).send({
            type: 'success',
            message: 'Pessoas listadas com sucesso!',
            data: dados,
        });

    }catch(error){
        console.error(error.message);

        res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro ao buscar as pessoas.',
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

        const pessoa = await Pessoas.findByPk(id);

        if (!pessoa) {
            return res.status(404).send({
                type: 'error',
                message: 'Pessoa não encontrada!',
                data: null,
            });
        }

        return res.status(200).send({
            type: 'success',
            message: 'Pessoa encontrada com sucesso!',
            data: pessoa,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao buscar a pessoa.',
            data: error.message,
        });
    }
};

const update = async (req, res) => {
    try {
        const { id } = req.params;
        
        if(isNaN(id)){
            return res.status(400).send({
                type: 'error',
                message: 'O id deve ser um número!',
                data: null,
            });
        }

        const pessoa = await Pessoas.findByPk(id);

        if(!pessoa){
            return res.status(404).send({
                type: 'error',
                message: 'Pessoa não encontrada!',
                data: null,
            });
        }

        
        if (req.body.senha) {
            // O próprio usuário precisa confirmar a senha atual para trocá-la.
            if (String(req.user?.idUsuario) === String(pessoa.id)) {
                const senhaConfere = req.body.senhaAtual
                    && await bcrypt.compare(req.body.senhaAtual, pessoa.senha);
                if (!senhaConfere) {
                    return res.status(400).send({
                        type: 'error',
                        message: 'Senha atual incorreta!',
                        data: null,
                    });
                }
            }
            const saltRounds = 10;
            req.body.senha = await bcrypt.hash(req.body.senha, saltRounds);
        }

        Object.keys(req.body).forEach(key => {
            if (['nome', 'email', 'senha', 'cpf', 'data_nascimento'].includes(key)) {
                pessoa[key] = req.body[key];
            }
        });

        await pessoa.save();

        const pessoaData = pessoa.toJSON();
        delete pessoaData.senha; 

        return res.status(200).send({
            type: 'success',
            message: 'Pessoa atualizada com sucesso!',
            data: pessoaData,
        });

    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro ao atualizar a pessoa, revise o id e tente novamente.',
            data: error.message,
        });
    }
}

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

        const pessoa = await Pessoas.findByPk(id);

        if (!pessoa) {
            return res.status(404).send({
                type: 'error',
                message: 'Pessoa não encontrada!',
                data: null,
            });
        }

        await pessoa.destroy();

        return res.status(200).send({
            type: 'success',
            message: 'Pessoa deletada com sucesso!',
            data: null,
        });

    } catch (error) {
        console.error("Erro no destroy:", error.message);

        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao excluir a pessoa.',
            data: process.env.NODE_ENV === 'development' ? error.message : null,
        });
    }
}

const register = async (req, res) => {
    try {
        const { nome, email, senha, cpf, data_nascimento } = req.body;

        if(!nome || !email || !senha){
            return res.status(400).send({
                type: 'error',
                message: 'Nome, email e senha são obrigatórios!',
                data: null,
            });
        }

        const saltRounds = 10;
        const senhaHash = await bcrypt.hash(senha, saltRounds);

        const pessoa = await Pessoas.create({
            nome,
            email,
            senha: senhaHash, 
            cpf,
            data_nascimento
        });

        const token = jwt.sign(
            { 
                idUsuario: pessoa.id,
                nomeUsuario: pessoa.nome,
                emailUsuario: pessoa.email
            }, 
            process.env.SECRET_KEY, 
            { expiresIn: '8h' } 
        );
        
        return res.status(201).send({
            type: 'success',
            message: 'Pessoa criada com sucesso!',
            data: { ...(await montarSessao(pessoa)), token },
        });
    } catch(error){
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro ao criar a pessoa.',
            data: error.message,
        });
    }
}

const login = async (req, res) => {
    try {
        const { email, senha } = req.body;

        if(!email || !senha){
            return res.status(400).send({
                type: 'error',
                message: 'Email e senha são obrigatórios!',
                data: null,
            });
        }

        const pessoa = await Pessoas.findOne({ where: { email } });

        if (!pessoa) {
            return res.status(404).send({
                type: 'error',
                message: 'Pessoa não encontrada!',
                data: null,
            });
        }

        const isPasswordValid = await bcrypt.compare(senha, pessoa.senha);

        if (!isPasswordValid) {
            return res.status(401).send({
                type: 'error',
                message: 'Senha incorreta!',
                data: null,
            });
        }

        const token = jwt.sign(
                { 
                    idUsuario: pessoa.id, 
                    nomeUsuario: pessoa.nome,
                    emailUsuario: pessoa.email
                }, 
                process.env.SECRET_KEY, 
                { expiresIn: '8h' } 
            );

        return res.status(200).send({
            type: 'success',
            message: 'Login realizado com sucesso!',
            data: { ...(await montarSessao(pessoa)), token },
        });
    } catch (error) {
        console.error(error.message);
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro ao realizar o login.',
            data: error.message,
        });
    }
}   


const delegarPerfil = async (req, res) => {
    try {
        const { id } = req.params; 
        
        const { papel } = req.body; 

        const papeisPermitidos = ['admin', 'entregador', 'cliente', 'restaurante'];
        if (!papeisPermitidos.includes(papel)) {
            return res.status(400).send({ 
                type: 'error', 
                message: 'Perfil inválido! Escolha um perfil válido.' 
            });
        }

        const pessoa = await Pessoas.findByPk(id);
        if (!pessoa) {
            return res.status(404).send({ 
                type: 'error', 
                message: 'Pessoa não encontrada no sistema!' 
            });
        }

        const perfilExistente = await PerfilUsuario.findOne({
            where: { id_pessoa: id, papel: papel }
        });

        if (perfilExistente) {
            return res.status(400).send({ 
                type: 'error', 
                message: `Esta pessoa já possui o perfil de ${papel}!` 
            });
        }

        const novoPerfil = await PerfilUsuario.create({
            papel: papel,
            id_pessoa: id
        });

        return res.status(201).send({
            type: 'success',
            message: `O perfil de '${papel}' foi delegado com sucesso para ${pessoa.nome}!`,
            data: novoPerfil
        });

    } catch (error) {
        console.error(error);
        return res.status(500).send({ 
            type: 'error', 
            message: 'Erro interno ao delegar o perfil.', 
            data: error.message 
        });
    }
};

const esqueceuSenha = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).send({
                type: 'error',
                message: 'O email é obrigatório para recuperar a senha!',
                data: null,
            });
        }

        const pessoa = await Pessoas.findOne({ where: { email } });

        if (pessoa) {
            const token = Math.floor(100000 + Math.random() * 900000).toString();


            await pessoa.update({ token_recuperacao: token });
            console.log('Token gerado e salvo:', token);

            const emailEnviado = await enviarEmail(
                'Equipe ifood',
                pessoa.email,
                'Recuperação de Senha',
                `<p>Olá, ${pessoa.nome}!</p>
                <p>Você solicitou a recuperação de senha. Digite o código abaixo no aplicativo:</p>
                <p><strong>${token}</strong></p>`
            );

            if (!emailEnviado) {
                console.error(`Falha ao enviar email de recuperação para: ${pessoa.email}`);
            }
        }

        return res.status(200).send({
            type: 'success',
            message: 'Se o email estiver cadastrado, um código de recuperação foi enviado para sua caixa de entrada.',
            data: null,
        });

    } catch (error) {
        console.error("Erro no esqueceuSenha:", error.message);
        
        return res.status(500).send({
            type: 'error',
            message: 'Ops! Ocorreu um erro interno ao processar a recuperação de senha.',
            data: null,
        });
    }
};




export default {
    get,
    getById,
    update,
    destroy,
    register,
    login,
    delegarPerfil,
    esqueceuSenha
};

