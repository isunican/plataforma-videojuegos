import { beforeEach, describe, expect, it } from 'vitest';
import {
  crearEntorno,
  ID_ANA,
  ID_DEMO,
  usuario,
  type Entorno,
} from './ayudas';

describe('Casos de uso · Gestión de usuarios', () => {
  let entorno: Entorno;

  beforeEach(() => {
    entorno = crearEntorno();
  });

  describe('Registrar usuario', () => {
    it('registra un usuario nuevo con rol usuario y le asigna un identificador', () => {
      const { servicios } = entorno;
      const resultado = servicios.usuarios.registrarUsuario({
        nombre: '  nueva  ',
        password: 'clave123',
      });

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toMatchObject({
        id: 'u4',
        nombre: 'nueva',
        rol: 'usuario',
        juegos: [],
        deseados: [],
        valoraciones: [],
      });
      expect(servicios.usuarios.iniciarSesion('nueva', 'clave123').ok).toBe(true);
    });

    it('rechaza nombres duplicados sin distinguir mayúsculas', () => {
      const resultado = entorno.servicios.usuarios.registrarUsuario({
        nombre: 'DEMO',
        password: 'clave123',
      });

      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/ya existe/i);
    });

    it('rechaza datos inválidos de nombre o contraseña', () => {
      const { servicios } = entorno;
      expect(
        servicios.usuarios.registrarUsuario({ nombre: 'a', password: 'clave' }).ok,
      ).toBe(false);
      expect(
        servicios.usuarios.registrarUsuario({ nombre: 'valido', password: 'ab' }).ok,
      ).toBe(false);
    });

    it('permite al administrador registrar usuarios con rol administrador', () => {
      const resultado = entorno.servicios.usuarios.registrarUsuario({
        nombre: 'jefe',
        password: 'clave123',
        rol: 'administrador',
      });

      expect(resultado.ok).toBe(true);
      expect(resultado.datos?.rol).toBe('administrador');
    });
  });

  describe('Iniciar sesión', () => {
    it('devuelve el identificador del usuario con credenciales válidas', () => {
      const resultado = entorno.servicios.usuarios.iniciarSesion('demo', 'demo');

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toBe(ID_DEMO);
    });

    it('rechaza contraseña incorrecta y usuario inexistente', () => {
      const { servicios } = entorno;
      const malaClave = servicios.usuarios.iniciarSesion('demo', 'incorrecta');
      const inexistente = servicios.usuarios.iniciarSesion('nadie', 'demo');

      expect(malaClave.ok).toBe(false);
      expect(malaClave.mensaje).toMatch(/incorrectos/i);
      expect(inexistente.ok).toBe(false);
    });
  });

  describe('Ver perfil', () => {
    it('devuelve los datos del usuario existente', () => {
      const resultado = entorno.servicios.usuarios.verPerfil(ID_DEMO);

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toMatchObject({
        id: ID_DEMO,
        nombre: 'demo',
        rol: 'usuario',
      });
      expect(resultado.datos?.juegos.length).toBeGreaterThan(0);
    });

    it('devuelve error si el usuario no existe', () => {
      const resultado = entorno.servicios.usuarios.verPerfil('u999');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/no existe/i);
    });
  });

  describe('Modificar perfil', () => {
    it('actualiza nombre y contraseña y permite iniciar sesión con los nuevos datos', () => {
      const { servicios } = entorno;
      const resultado = servicios.usuarios.modificarPerfil(ID_DEMO, {
        nombre: 'demo2',
        password: 'nueva123',
      });

      expect(resultado.ok).toBe(true);
      expect(usuario(servicios, ID_DEMO).nombre).toBe('demo2');
      expect(servicios.usuarios.iniciarSesion('demo2', 'nueva123').ok).toBe(true);
      expect(servicios.usuarios.iniciarSesion('demo', 'demo').ok).toBe(false);
    });

    it('rechaza nombres ya usados por otro usuario y datos inválidos', () => {
      const { servicios } = entorno;
      const duplicado = servicios.usuarios.modificarPerfil(ID_DEMO, {
        nombre: 'ANA',
        password: 'clave123',
      });
      const nombreCorto = servicios.usuarios.modificarPerfil(ID_DEMO, {
        nombre: 'x',
        password: 'clave123',
      });
      const claveCorta = servicios.usuarios.modificarPerfil(ID_DEMO, {
        nombre: 'demo',
        password: 'ab',
      });
      const inexistente = servicios.usuarios.modificarPerfil('u999', {
        nombre: 'fantasma',
        password: 'clave123',
      });

      expect(duplicado.ok).toBe(false);
      expect(duplicado.mensaje).toMatch(/ya existe/i);
      expect(nombreCorto.ok).toBe(false);
      expect(claveCorta.ok).toBe(false);
      expect(inexistente.ok).toBe(false);
      expect(usuario(servicios, ID_ANA).nombre).toBe('ana');
    });
  });

  describe('Eliminar usuario', () => {
    it('elimina la cuenta y sus datos y ya no permite iniciar sesión', () => {
      const { servicios } = entorno;
      const registro = servicios.usuarios.registrarUsuario({
        nombre: 'temporal',
        password: 'clave123',
      });
      const id = registro.datos!.id;

      const eliminacion = servicios.usuarios.eliminarUsuario(id);

      expect(eliminacion.ok).toBe(true);
      expect(servicios.usuarios.verPerfil(id).ok).toBe(false);
      expect(servicios.usuarios.iniciarSesion('temporal', 'clave123').ok).toBe(false);
    });

    it('devuelve error al eliminar un usuario inexistente', () => {
      const resultado = entorno.servicios.usuarios.eliminarUsuario('u999');
      expect(resultado.ok).toBe(false);
    });
  });

  describe('Cerrar sesión', () => {
    it('confirma el cierre de sesión de un usuario existente', () => {
      expect(entorno.servicios.usuarios.cerrarSesion(ID_DEMO)).toBe(true);
    });

    it('devuelve false para un usuario inexistente', () => {
      expect(entorno.servicios.usuarios.cerrarSesion('u999')).toBe(false);
    });
  });
});
