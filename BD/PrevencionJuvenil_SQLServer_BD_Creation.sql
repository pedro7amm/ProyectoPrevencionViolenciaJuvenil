-- WORLD SOLUTIONS CR | Instalación consolidada para SQL Server.
-- Ejecutar en SSMS con Consulta > Modo SQLCMD, conectado al servidor local.
-- Respaldar una base existente antes de ejecutar. No incluye cuentas ni datos locales.
-- Si la base ya tiene registros, omite los datos de demostración.
-- Si el esquema base está incompleto o es anterior a la corrección Distrito, detiene el proceso.
:ON ERROR EXIT
USE [master];
GO
IF DB_ID(N'PrevencionJuvenil') IS NULL
    CREATE DATABASE [PrevencionJuvenil];
GO
USE [PrevencionJuvenil];
GO
SET XACT_ABORT ON;
GO
-- 1. Esquema original corregido e índices.
DECLARE @tablasBase int = CASE WHEN OBJECT_ID(N'dbo.Provincia', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Canton', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Distrito', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.tipoCatalogo', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.catalogo', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Direccion', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Comunidad', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Usuario', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Actividad', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Participacion', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Alerta', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.Seguimiento', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.CentroEducativo', N'U') IS NULL THEN 0 ELSE 1 END +
    CASE WHEN OBJECT_ID(N'dbo.UsuarioCentroEducativo', N'U') IS NULL THEN 0 ELSE 1 END;
IF OBJECT_ID(N'dbo.Distito', N'U') IS NOT NULL
    THROW 50010, N'Esquema antiguo Distito: aplicar la corrección de nombres antes de continuar.', 1;
IF @tablasBase NOT IN (0, 14)
    THROW 50011, N'Esquema base incompleto. Revisar antes de continuar.', 1;
IF @tablasBase = 0
BEGIN
    BEGIN TRANSACTION;
    CREATE TABLE [dbo].[Provincia] (
        [idProvincia] INT IDENTITY(1,1) NOT NULL,
        [descripcion_provincia] NVARCHAR(45) NOT NULL,
        [activo] BIT NOT NULL,
        CONSTRAINT [PK_Provincia] PRIMARY KEY ([idProvincia])
    );

    CREATE TABLE [dbo].[Canton] (
        [idCanton] INT IDENTITY(1,1) NOT NULL,
        [descripcion_canton] NVARCHAR(45) NOT NULL,
        [activo] BIT NOT NULL,
        [Provincia_idProvincia] INT NOT NULL,
        CONSTRAINT [PK_Canton] PRIMARY KEY ([idCanton]),
        CONSTRAINT [fk_Canton_Provincia1] FOREIGN KEY ([Provincia_idProvincia]) REFERENCES [dbo].[Provincia] ([idProvincia])
    );

    CREATE TABLE [dbo].[Distrito] (
        [idDistrito] INT IDENTITY(1,1) NOT NULL,
        [descripcion_distrito] NVARCHAR(45) NOT NULL,
        [activo] BIT NOT NULL,
        [codigo_postal] NVARCHAR(12) NOT NULL,
        [Canton_idCanton] INT NOT NULL,
        CONSTRAINT [PK_Distrito] PRIMARY KEY ([idDistrito]),
        CONSTRAINT [fk_Distrito_Canton1] FOREIGN KEY ([Canton_idCanton]) REFERENCES [dbo].[Canton] ([idCanton])
    );

    CREATE TABLE [dbo].[tipoCatalogo] (
        [idtipoCatalogo] INT IDENTITY(1,1) NOT NULL,
        [nombre_catalogo] NVARCHAR(45) NOT NULL,
        [activo] BIT NOT NULL,
        CONSTRAINT [PK_tipoCatalogo] PRIMARY KEY ([idtipoCatalogo])
    );

    CREATE TABLE [dbo].[catalogo] (
        [idcatalogo] INT IDENTITY(1,1) NOT NULL,
        [descripcion_catalogo] NVARCHAR(45) NOT NULL,
        [activo] BIT NOT NULL,
        [tipoCatalogo_idtipoCatalogo] INT NOT NULL,
        CONSTRAINT [PK_catalogo] PRIMARY KEY ([idcatalogo]),
        CONSTRAINT [fk_catalogo_tipoCatalogo1] FOREIGN KEY ([tipoCatalogo_idtipoCatalogo]) REFERENCES [dbo].[tipoCatalogo] ([idtipoCatalogo])
    );

    CREATE TABLE [dbo].[Direccion] (
        [idDireccion] INT IDENTITY(1,1) NOT NULL,
        [otras_sennas] NVARCHAR(100) NOT NULL,
        [activo] BIT NOT NULL,
        [tipoDireccion_idcatalogo] INT NOT NULL,
        [Distrito_idDistrito1] INT NOT NULL,
        CONSTRAINT [PK_Direccion] PRIMARY KEY ([idDireccion]),
        CONSTRAINT [fk_DireccionCliente_catalogo1] FOREIGN KEY ([tipoDireccion_idcatalogo]) REFERENCES [dbo].[catalogo] ([idcatalogo]),
        CONSTRAINT [fk_Direccion_Distrito1] FOREIGN KEY ([Distrito_idDistrito1]) REFERENCES [dbo].[Distrito] ([idDistrito])
    );

    CREATE TABLE [dbo].[Comunidad] (
        [idComunidad] INT IDENTITY(1,1) NOT NULL,
        [nombre_comunidad] NVARCHAR(45) NOT NULL,
        [descripcion_comunidad] NVARCHAR(45) NOT NULL,
        [Direccion_comunidad_idDireccion] INT NOT NULL,
        CONSTRAINT [PK_Comunidad] PRIMARY KEY ([idComunidad]),
        CONSTRAINT [fk_Comunidad_Direccion1] FOREIGN KEY ([Direccion_comunidad_idDireccion]) REFERENCES [dbo].[Direccion] ([idDireccion])
    );

    CREATE TABLE [dbo].[Usuario] (
        [idUsuario] INT IDENTITY(1,1) NOT NULL,
        [cedula_usuario] NVARCHAR(20) NOT NULL,
        [nombre_usuario] NVARCHAR(20) NOT NULL,
        [apellido1_usuario] NVARCHAR(20) NOT NULL,
        [apellido2_usuario] NVARCHAR(20) NOT NULL,
        [fecha_nacimiento_usuario] DATE NOT NULL,
        [fecha_registro_usuario] DATETIME2(0) NOT NULL,
        [activo] BIT NOT NULL,
        [catalogoGeneroUsuario_idcatalogo] INT NOT NULL,
        [Comunidad_idComunidad] INT NOT NULL,
        [catalogoTipoUsuario_idcatalogo] INT NOT NULL,
        CONSTRAINT [PK_Usuario] PRIMARY KEY ([idUsuario]),
        CONSTRAINT [fk_Usuario_catalogo1] FOREIGN KEY ([catalogoGeneroUsuario_idcatalogo]) REFERENCES [dbo].[catalogo] ([idcatalogo]),
        CONSTRAINT [fk_Usuario_Comunidad1] FOREIGN KEY ([Comunidad_idComunidad]) REFERENCES [dbo].[Comunidad] ([idComunidad]),
        CONSTRAINT [fk_Usuario_catalogo2] FOREIGN KEY ([catalogoTipoUsuario_idcatalogo]) REFERENCES [dbo].[catalogo] ([idcatalogo])
    );

    CREATE TABLE [dbo].[Actividad] (
        [idActividad] INT IDENTITY(1,1) NOT NULL,
        [nombre_actividad] NVARCHAR(45) NOT NULL,
        [descripcion_actividad] NVARCHAR(120) NOT NULL,
        [fecha_inicio_actividad] DATETIME2(0) NOT NULL,
        [fecha_fin_actividad] DATETIME2(0) NOT NULL,
        [cupo_maximo_actividad] INT NOT NULL,
        [Comunidad_idComunidad] INT NOT NULL,
        [catalogoEstadoActividad_idcatalogo] INT NOT NULL,
        [Direccion_idDireccion] INT NOT NULL,
        CONSTRAINT [PK_Actividad] PRIMARY KEY ([idActividad]),
        CONSTRAINT [CK_Actividad_fechas] CHECK ([fecha_fin_actividad] > [fecha_inicio_actividad]),
        CONSTRAINT [CK_Actividad_cupo] CHECK ([cupo_maximo_actividad] > 0),
        CONSTRAINT [fk_Actividad_Comunidad1] FOREIGN KEY ([Comunidad_idComunidad]) REFERENCES [dbo].[Comunidad] ([idComunidad]),
        CONSTRAINT [fk_Actividad_catalogo1] FOREIGN KEY ([catalogoEstadoActividad_idcatalogo]) REFERENCES [dbo].[catalogo] ([idcatalogo]),
        CONSTRAINT [fk_Actividad_Direccion1] FOREIGN KEY ([Direccion_idDireccion]) REFERENCES [dbo].[Direccion] ([idDireccion])
    );

    CREATE TABLE [dbo].[Participacion] (
        [idParticipacion] INT IDENTITY(1,1) NOT NULL,
        [fecha_inscripcion] DATETIME2(0) NOT NULL,
        [asistio] BIT NOT NULL,
        [Usuario_idUsuario] INT NOT NULL,
        [Actividad_idActividad] INT NOT NULL,
        CONSTRAINT [PK_Participacion] PRIMARY KEY ([idParticipacion]),
        CONSTRAINT [UQ_Participacion_Usuario_Actividad] UNIQUE ([Usuario_idUsuario], [Actividad_idActividad]),
        CONSTRAINT [fk_Participacion_Usuario1] FOREIGN KEY ([Usuario_idUsuario]) REFERENCES [dbo].[Usuario] ([idUsuario]),
        CONSTRAINT [fk_Participacion_Actividad1] FOREIGN KEY ([Actividad_idActividad]) REFERENCES [dbo].[Actividad] ([idActividad])
    );

    CREATE TABLE [dbo].[Alerta] (
        [idAlerta] INT IDENTITY(1,1) NOT NULL,
        [asunto_alerta] NVARCHAR(45) NOT NULL,
        [descripcion_alerta] NVARCHAR(120) NOT NULL,
        [fecha_alerta] DATETIME2(0) NOT NULL,
        [estudiante_idUsuario] INT NOT NULL,
        [encargadoCreacionAlerta_idUsuario1] INT NOT NULL,
        [catalogoTipoAlerta_idcatalogo] INT NOT NULL,
        [catalogoEstadoAlerta_idcatalogo] INT NOT NULL,
        CONSTRAINT [PK_Alerta] PRIMARY KEY ([idAlerta]),
        CONSTRAINT [fk_Alerta_Usuario1] FOREIGN KEY ([estudiante_idUsuario]) REFERENCES [dbo].[Usuario] ([idUsuario]),
        CONSTRAINT [fk_Alerta_catalogo1] FOREIGN KEY ([catalogoTipoAlerta_idcatalogo]) REFERENCES [dbo].[catalogo] ([idcatalogo]),
        CONSTRAINT [fk_Alerta_catalogo2] FOREIGN KEY ([catalogoEstadoAlerta_idcatalogo]) REFERENCES [dbo].[catalogo] ([idcatalogo]),
        CONSTRAINT [fk_Alerta_Usuario2] FOREIGN KEY ([encargadoCreacionAlerta_idUsuario1]) REFERENCES [dbo].[Usuario] ([idUsuario])
    );

    CREATE TABLE [dbo].[Seguimiento] (
        [idSeguimiento] INT IDENTITY(1,1) NOT NULL,
        [asunto_seguimiento] NVARCHAR(45) NOT NULL,
        [descripcion_seguimiento] NVARCHAR(255) NOT NULL,
        [fecha_seguimiento] DATETIME2(0) NOT NULL,
        [encargadoSeguimiento_idUsuario] INT NOT NULL,
        [estudianteSeguimiento_idUsuario] INT NOT NULL,
        CONSTRAINT [PK_Seguimiento] PRIMARY KEY ([idSeguimiento]),
        CONSTRAINT [fk_Seguimiento_Usuario1] FOREIGN KEY ([encargadoSeguimiento_idUsuario]) REFERENCES [dbo].[Usuario] ([idUsuario]),
        CONSTRAINT [fk_Seguimiento_Usuario2] FOREIGN KEY ([estudianteSeguimiento_idUsuario]) REFERENCES [dbo].[Usuario] ([idUsuario])
    );

    CREATE TABLE [dbo].[CentroEducativo] (
        [idCentroEducativo] INT IDENTITY(1,1) NOT NULL,
        [nombre_centroEducativo] NVARCHAR(90) NOT NULL,
        [fecha_registro_centroEducativo] DATETIME2(0) NOT NULL,
        [activo] BIT NOT NULL,
        [Direccion_idDireccion] INT NOT NULL,
        CONSTRAINT [PK_CentroEducativo] PRIMARY KEY ([idCentroEducativo]),
        CONSTRAINT [fk_CentroEducativo_Direccion1] FOREIGN KEY ([Direccion_idDireccion]) REFERENCES [dbo].[Direccion] ([idDireccion])
    );

    CREATE TABLE [dbo].[UsuarioCentroEducativo] (
        [idUsuarioCentroEducativo] INT IDENTITY(1,1) NOT NULL,
        [estudianteActivo] BIT NOT NULL,
        [Usuario_idUsuario] INT NOT NULL,
        [CentroEducativo_idCentroEducativo] INT NOT NULL,
        CONSTRAINT [PK_UsuarioCentroEducativo] PRIMARY KEY ([idUsuarioCentroEducativo]),
        CONSTRAINT [fk_UsuarioCentroEducativo_Usuario1] FOREIGN KEY ([Usuario_idUsuario]) REFERENCES [dbo].[Usuario] ([idUsuario]),
        CONSTRAINT [fk_UsuarioCentroEducativo_CentroEducativo1] FOREIGN KEY ([CentroEducativo_idCentroEducativo]) REFERENCES [dbo].[CentroEducativo] ([idCentroEducativo])
    );

    CREATE INDEX [fk_Canton_Provincia1_idx] ON [dbo].[Canton] ([Provincia_idProvincia]);

    CREATE INDEX [fk_Distrito_Canton1_idx] ON [dbo].[Distrito] ([Canton_idCanton]);

    CREATE INDEX [fk_catalogo_tipoCatalogo1_idx] ON [dbo].[catalogo] ([tipoCatalogo_idtipoCatalogo]);

    CREATE INDEX [fk_DireccionCliente_catalogo1_idx] ON [dbo].[Direccion] ([tipoDireccion_idcatalogo]);

    CREATE INDEX [fk_Direccion_Distrito1_idx] ON [dbo].[Direccion] ([Distrito_idDistrito1]);

    CREATE INDEX [fk_Comunidad_Direccion1_idx] ON [dbo].[Comunidad] ([Direccion_comunidad_idDireccion]);

    CREATE INDEX [fk_Usuario_catalogo1_idx] ON [dbo].[Usuario] ([catalogoGeneroUsuario_idcatalogo]);

    CREATE INDEX [fk_Usuario_Comunidad1_idx] ON [dbo].[Usuario] ([Comunidad_idComunidad]);

    CREATE INDEX [fk_Usuario_catalogo2_idx] ON [dbo].[Usuario] ([catalogoTipoUsuario_idcatalogo]);

    CREATE INDEX [fk_Actividad_Comunidad1_idx] ON [dbo].[Actividad] ([Comunidad_idComunidad]);

    CREATE INDEX [fk_Actividad_catalogo1_idx] ON [dbo].[Actividad] ([catalogoEstadoActividad_idcatalogo]);

    CREATE INDEX [fk_Actividad_Direccion1_idx] ON [dbo].[Actividad] ([Direccion_idDireccion]);

    CREATE INDEX [fk_Participacion_Usuario1_idx] ON [dbo].[Participacion] ([Usuario_idUsuario]);

    CREATE INDEX [fk_Participacion_Actividad1_idx] ON [dbo].[Participacion] ([Actividad_idActividad]);

    CREATE INDEX [fk_Alerta_Usuario1_idx] ON [dbo].[Alerta] ([estudiante_idUsuario]);

    CREATE INDEX [fk_Alerta_catalogo1_idx] ON [dbo].[Alerta] ([catalogoTipoAlerta_idcatalogo]);

    CREATE INDEX [fk_Alerta_catalogo2_idx] ON [dbo].[Alerta] ([catalogoEstadoAlerta_idcatalogo]);

    CREATE INDEX [fk_Alerta_Usuario2_idx] ON [dbo].[Alerta] ([encargadoCreacionAlerta_idUsuario1]);

    CREATE INDEX [fk_Seguimiento_Usuario1_idx] ON [dbo].[Seguimiento] ([encargadoSeguimiento_idUsuario]);

    CREATE INDEX [fk_Seguimiento_Usuario2_idx] ON [dbo].[Seguimiento] ([estudianteSeguimiento_idUsuario]);

    CREATE INDEX [fk_CentroEducativo_Direccion1_idx] ON [dbo].[CentroEducativo] ([Direccion_idDireccion]);

    CREATE INDEX [fk_UsuarioCentroEducativo_Usuario1_idx] ON [dbo].[UsuarioCentroEducativo] ([Usuario_idUsuario]);

    CREATE INDEX [fk_UsuarioCentroEducativo_CentroEducativo1_idx] ON [dbo].[UsuarioCentroEducativo] ([CentroEducativo_idCentroEducativo]);
    COMMIT TRANSACTION;
END;
GO
-- 2. Datos originales ficticios, únicamente sobre las 14 tablas vacías.
IF NOT EXISTS (SELECT 1 FROM dbo.[Provincia]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Canton]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Distrito]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[tipoCatalogo]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[catalogo]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Direccion]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Comunidad]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Usuario]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Actividad]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Participacion]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Alerta]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[Seguimiento]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[CentroEducativo]) AND
    NOT EXISTS (SELECT 1 FROM dbo.[UsuarioCentroEducativo])
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- Evita duplicar el conjunto completo de datos si el script se ejecuta nuevamente.
        IF EXISTS (
            SELECT 1
            FROM [dbo].[Usuario]
            WHERE [cedula_usuario] = N'FICT-C1-0001'
        )
            THROW 50001, N'Los datos de prueba del Caso 1 ya fueron insertados.', 1;

        ---------------------------------------------------------------------------
        -- 1. Provincias
        ---------------------------------------------------------------------------
        DECLARE @ProvinciaSanJose INT;
        DECLARE @ProvinciaAlajuela INT;
        DECLARE @ProvinciaHeredia INT;

        INSERT INTO [dbo].[Provincia] ([descripcion_provincia], [activo])
        VALUES (N'San Jose', 1);
        SET @ProvinciaSanJose = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Provincia] ([descripcion_provincia], [activo])
        VALUES (N'Alajuela', 1);
        SET @ProvinciaAlajuela = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Provincia] ([descripcion_provincia], [activo])
        VALUES (N'Heredia', 1);
        SET @ProvinciaHeredia = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 2. Cantones
        ---------------------------------------------------------------------------
        DECLARE @CantonDesamparados INT;
        DECLARE @CantonAlajuelita INT;
        DECLARE @CantonSanJose INT;
        DECLARE @CantonAlajuela INT;
        DECLARE @CantonHeredia INT;

        INSERT INTO [dbo].[Canton]
            ([descripcion_canton], [activo], [Provincia_idProvincia])
        VALUES (N'Desamparados', 1, @ProvinciaSanJose);
        SET @CantonDesamparados = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Canton]
            ([descripcion_canton], [activo], [Provincia_idProvincia])
        VALUES (N'Alajuelita', 1, @ProvinciaSanJose);
        SET @CantonAlajuelita = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Canton]
            ([descripcion_canton], [activo], [Provincia_idProvincia])
        VALUES (N'San Jose', 1, @ProvinciaSanJose);
        SET @CantonSanJose = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Canton]
            ([descripcion_canton], [activo], [Provincia_idProvincia])
        VALUES (N'Alajuela', 1, @ProvinciaAlajuela);
        SET @CantonAlajuela = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Canton]
            ([descripcion_canton], [activo], [Provincia_idProvincia])
        VALUES (N'Heredia', 1, @ProvinciaHeredia);
        SET @CantonHeredia = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 3. Distritos
        ---------------------------------------------------------------------------
        DECLARE @DistritoSanMiguel INT;
        DECLARE @DistritoSanFelipe INT;
        DECLARE @DistritoHatillo INT;
        DECLARE @DistritoSanRafaelAlajuela INT;
        DECLARE @DistritoMercedes INT;

        INSERT INTO [dbo].[Distrito]
            ([descripcion_distrito], [activo], [codigo_postal], [Canton_idCanton])
        VALUES (N'San Miguel', 1, N'10302', @CantonDesamparados);
        SET @DistritoSanMiguel = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Distrito]
            ([descripcion_distrito], [activo], [codigo_postal], [Canton_idCanton])
        VALUES (N'San Felipe', 1, N'11005', @CantonAlajuelita);
        SET @DistritoSanFelipe = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Distrito]
            ([descripcion_distrito], [activo], [codigo_postal], [Canton_idCanton])
        VALUES (N'Hatillo', 1, N'10110', @CantonSanJose);
        SET @DistritoHatillo = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Distrito]
            ([descripcion_distrito], [activo], [codigo_postal], [Canton_idCanton])
        VALUES (N'San Rafael', 1, N'20108', @CantonAlajuela);
        SET @DistritoSanRafaelAlajuela = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Distrito]
            ([descripcion_distrito], [activo], [codigo_postal], [Canton_idCanton])
        VALUES (N'Mercedes', 1, N'40102', @CantonHeredia);
        SET @DistritoMercedes = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 4. Tipos de catalogo
        ---------------------------------------------------------------------------
        DECLARE @TipoGenero INT;
        DECLARE @TipoUsuario INT;
        DECLARE @TipoDireccion INT;
        DECLARE @TipoEstadoActividad INT;
        DECLARE @TipoAlerta INT;
        DECLARE @TipoEstadoAlerta INT;

        INSERT INTO [dbo].[tipoCatalogo] ([nombre_catalogo], [activo])
        VALUES (N'Genero', 1);
        SET @TipoGenero = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[tipoCatalogo] ([nombre_catalogo], [activo])
        VALUES (N'Tipo de usuario', 1);
        SET @TipoUsuario = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[tipoCatalogo] ([nombre_catalogo], [activo])
        VALUES (N'Tipo de direccion', 1);
        SET @TipoDireccion = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[tipoCatalogo] ([nombre_catalogo], [activo])
        VALUES (N'Estado de actividad', 1);
        SET @TipoEstadoActividad = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[tipoCatalogo] ([nombre_catalogo], [activo])
        VALUES (N'Tipo de alerta', 1);
        SET @TipoAlerta = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[tipoCatalogo] ([nombre_catalogo], [activo])
        VALUES (N'Estado de alerta', 1);
        SET @TipoEstadoAlerta = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 5. Valores de catalogo
        ---------------------------------------------------------------------------
        DECLARE @GeneroFemenino INT;
        DECLARE @GeneroMasculino INT;
        DECLARE @GeneroNoBinario INT;
        DECLARE @UsuarioEstudiante INT;
        DECLARE @UsuarioOrientador INT;
        DECLARE @UsuarioAdministrador INT;
        DECLARE @DireccionResidencial INT;
        DECLARE @DireccionCentroEducativo INT;
        DECLARE @DireccionComunitaria INT;
        DECLARE @ActividadPlanificada INT;
        DECLARE @ActividadEnCurso INT;
        DECLARE @ActividadFinalizada INT;
        DECLARE @ActividadNoApta INT;
        DECLARE @AlertaAusentismo INT;
        DECLARE @AlertaViolencia INT;
        DECLARE @AlertaConsumo INT;
        DECLARE @AlertaDesercion INT;
        DECLARE @AlertaNueva INT;
        DECLARE @AlertaEnSeguimiento INT;
        DECLARE @AlertaCerrada INT;

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Femenino', 1, @TipoGenero);
        SET @GeneroFemenino = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Masculino', 1, @TipoGenero);
        SET @GeneroMasculino = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'No binario', 1, @TipoGenero);
        SET @GeneroNoBinario = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Estudiante', 1, @TipoUsuario);
        SET @UsuarioEstudiante = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Orientador o facilitador', 1, @TipoUsuario);
        SET @UsuarioOrientador = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Administrador', 1, @TipoUsuario);
        SET @UsuarioAdministrador = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Residencial', 1, @TipoDireccion);
        SET @DireccionResidencial = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Centro educativo', 1, @TipoDireccion);
        SET @DireccionCentroEducativo = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Comunitaria', 1, @TipoDireccion);
        SET @DireccionComunitaria = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Planificada', 1, @TipoEstadoActividad);
        SET @ActividadPlanificada = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'En curso', 1, @TipoEstadoActividad);
        SET @ActividadEnCurso = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Finalizada', 1, @TipoEstadoActividad);
        SET @ActividadFinalizada = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'No apta', 1, @TipoEstadoActividad);
        SET @ActividadNoApta = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Ausentismo recurrente', 1, @TipoAlerta);
        SET @AlertaAusentismo = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Violencia o conflicto', 1, @TipoAlerta);
        SET @AlertaViolencia = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Riesgo de consumo de sustancias', 1, @TipoAlerta);
        SET @AlertaConsumo = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Riesgo de desercion escolar', 1, @TipoAlerta);
        SET @AlertaDesercion = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Nueva', 1, @TipoEstadoAlerta);
        SET @AlertaNueva = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'En seguimiento', 1, @TipoEstadoAlerta);
        SET @AlertaEnSeguimiento = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[catalogo]
            ([descripcion_catalogo], [activo], [tipoCatalogo_idtipoCatalogo])
        VALUES (N'Cerrada', 1, @TipoEstadoAlerta);
        SET @AlertaCerrada = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 6. Direcciones: cinco comunitarias y tres de centros educativos
        ---------------------------------------------------------------------------
        DECLARE @DirComunidad1 INT;
        DECLARE @DirComunidad2 INT;
        DECLARE @DirComunidad3 INT;
        DECLARE @DirComunidad4 INT;
        DECLARE @DirComunidad5 INT;
        DECLARE @DirCentro1 INT;
        DECLARE @DirCentro2 INT;
        DECLARE @DirCentro3 INT;

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Casa comunal, 100 metros al norte del parque', 1, @DireccionComunitaria, @DistritoSanMiguel);
        SET @DirComunidad1 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Salon multiuso frente a la plaza de deportes', 1, @DireccionComunitaria, @DistritoSanFelipe);
        SET @DirComunidad2 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Centro civico, costado oeste de la biblioteca', 1, @DireccionComunitaria, @DistritoHatillo);
        SET @DirComunidad3 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Asociacion de desarrollo, segunda planta', 1, @DireccionComunitaria, @DistritoSanRafaelAlajuela);
        SET @DirComunidad4 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Centro cultural, 50 metros al sur de la iglesia', 1, @DireccionComunitaria, @DistritoMercedes);
        SET @DirComunidad5 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Costado norte del parque de San Miguel', 1, @DireccionCentroEducativo, @DistritoSanMiguel);
        SET @DirCentro1 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'200 metros al este de la clinica de Hatillo', 1, @DireccionCentroEducativo, @DistritoHatillo);
        SET @DirCentro2 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Direccion]
            ([otras_sennas], [activo], [tipoDireccion_idcatalogo], [Distrito_idDistrito1])
        VALUES (N'Frente a la plaza principal de Mercedes', 1, @DireccionCentroEducativo, @DistritoMercedes);
        SET @DirCentro3 = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 7. Cinco comunidades solicitadas en el Caso 1
        ---------------------------------------------------------------------------
        DECLARE @Comunidad1 INT;
        DECLARE @Comunidad2 INT;
        DECLARE @Comunidad3 INT;
        DECLARE @Comunidad4 INT;
        DECLARE @Comunidad5 INT;

        INSERT INTO [dbo].[Comunidad]
            ([nombre_comunidad], [descripcion_comunidad], [Direccion_comunidad_idDireccion])
        VALUES (N'Red Joven San Miguel', N'Prevencion y convivencia juvenil', @DirComunidad1);
        SET @Comunidad1 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Comunidad]
            ([nombre_comunidad], [descripcion_comunidad], [Direccion_comunidad_idDireccion])
        VALUES (N'Jovenes de San Felipe', N'Deporte y acompañamiento social', @DirComunidad2);
        SET @Comunidad2 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Comunidad]
            ([nombre_comunidad], [descripcion_comunidad], [Direccion_comunidad_idDireccion])
        VALUES (N'Construyendo Futuro Hatillo', N'Apoyo escolar y familiar', @DirComunidad3);
        SET @Comunidad3 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Comunidad]
            ([nombre_comunidad], [descripcion_comunidad], [Direccion_comunidad_idDireccion])
        VALUES (N'Alajuela Convive', N'Arte comunitario y mediacion', @DirComunidad4);
        SET @Comunidad4 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Comunidad]
            ([nombre_comunidad], [descripcion_comunidad], [Direccion_comunidad_idDireccion])
        VALUES (N'Mercedes en Accion', N'Prevencion de riesgos juveniles', @DirComunidad5);
        SET @Comunidad5 = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 8. Usuarios ficticios: estudiantes, orientadores y administrador
        ---------------------------------------------------------------------------
        DECLARE @Ana INT;
        DECLARE @Luis INT;
        DECLARE @Camila INT;
        DECLARE @Diego INT;
        DECLARE @Sofia INT;
        DECLARE @Andres INT;
        DECLARE @Marta INT;
        DECLARE @Carlos INT;
        DECLARE @Elena INT;

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0001', N'Ana', N'Rivera', N'Soto', '2010-04-12', '2026-09-01T08:00:00',
             1, @GeneroFemenino, @Comunidad1, @UsuarioEstudiante);
        SET @Ana = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0002', N'Luis', N'Mora', N'Vega', '2009-08-21', '2026-09-02T09:00:00',
             1, @GeneroMasculino, @Comunidad2, @UsuarioEstudiante);
        SET @Luis = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0003', N'Camila', N'Rojas', N'Leon', '2011-01-30', '2026-09-03T10:00:00',
             1, @GeneroFemenino, @Comunidad3, @UsuarioEstudiante);
        SET @Camila = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0004', N'Diego', N'Campos', N'Ruiz', '2008-11-15', '2026-09-04T11:00:00',
             1, @GeneroMasculino, @Comunidad4, @UsuarioEstudiante);
        SET @Diego = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0005', N'Sofia', N'Jimenez', N'Castro', '2010-06-05', '2026-09-05T08:30:00',
             1, @GeneroNoBinario, @Comunidad5, @UsuarioEstudiante);
        SET @Sofia = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0006', N'Andres', N'Solano', N'Mendez', '2009-02-18', '2026-08-15T08:00:00',
             0, @GeneroMasculino, @Comunidad1, @UsuarioEstudiante);
        SET @Andres = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0101', N'Marta', N'Quesada', N'Lopez', '1987-03-14', '2026-08-20T07:30:00',
             1, @GeneroFemenino, @Comunidad1, @UsuarioOrientador);
        SET @Marta = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0102', N'Carlos', N'Velasquez', N'Mora', '1984-07-09', '2026-08-21T07:30:00',
             1, @GeneroMasculino, @Comunidad4, @UsuarioOrientador);
        SET @Carlos = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Usuario]
            ([cedula_usuario], [nombre_usuario], [apellido1_usuario], [apellido2_usuario],
             [fecha_nacimiento_usuario], [fecha_registro_usuario], [activo],
             [catalogoGeneroUsuario_idcatalogo], [Comunidad_idComunidad],
             [catalogoTipoUsuario_idcatalogo])
        VALUES
            (N'FICT-C1-0201', N'Elena', N'Chaves', N'Rojas', '1982-12-02', '2026-08-01T08:00:00',
             1, @GeneroFemenino, @Comunidad3, @UsuarioAdministrador);
        SET @Elena = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 9. Seis actividades en cinco comunidades
        ---------------------------------------------------------------------------
        DECLARE @Actividad1 INT;
        DECLARE @Actividad2 INT;
        DECLARE @Actividad3 INT;
        DECLARE @Actividad4 INT;
        DECLARE @Actividad5 INT;
        DECLARE @Actividad6 INT;

        INSERT INTO [dbo].[Actividad]
            ([nombre_actividad], [descripcion_actividad], [fecha_inicio_actividad],
             [fecha_fin_actividad], [cupo_maximo_actividad], [Comunidad_idComunidad],
             [catalogoEstadoActividad_idcatalogo], [Direccion_idDireccion])
        VALUES
            (N'Resolucion pacifica', N'Taller de mediacion y resolucion de conflictos juveniles',
             '2026-09-10T14:00:00', '2026-09-10T17:00:00', 25,
             @Comunidad1, @ActividadFinalizada, @DirComunidad1);
        SET @Actividad1 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Actividad]
            ([nombre_actividad], [descripcion_actividad], [fecha_inicio_actividad],
             [fecha_fin_actividad], [cupo_maximo_actividad], [Comunidad_idComunidad],
             [catalogoEstadoActividad_idcatalogo], [Direccion_idDireccion])
        VALUES
            (N'Liga deportiva', N'Entrenamientos deportivos y habilidades para la convivencia',
             '2026-11-01T09:00:00', '2026-12-15T11:00:00', 30,
             @Comunidad2, @ActividadEnCurso, @DirComunidad2);
        SET @Actividad2 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Actividad]
            ([nombre_actividad], [descripcion_actividad], [fecha_inicio_actividad],
             [fecha_fin_actividad], [cupo_maximo_actividad], [Comunidad_idComunidad],
             [catalogoEstadoActividad_idcatalogo], [Direccion_idDireccion])
        VALUES
            (N'Mentoria escolar', N'Acompañamiento para prevenir la desercion y reforzar estudios',
             '2026-12-01T15:00:00', '2026-12-20T17:00:00', 20,
             @Comunidad3, @ActividadPlanificada, @DirComunidad3);
        SET @Actividad3 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Actividad]
            ([nombre_actividad], [descripcion_actividad], [fecha_inicio_actividad],
             [fecha_fin_actividad], [cupo_maximo_actividad], [Comunidad_idComunidad],
             [catalogoEstadoActividad_idcatalogo], [Direccion_idDireccion])
        VALUES
            (N'Arte urbano', N'Expresion artistica comunitaria con acompañamiento profesional',
             '2026-10-05T13:00:00', '2026-10-20T16:00:00', 18,
             @Comunidad4, @ActividadFinalizada, @DirComunidad4);
        SET @Actividad4 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Actividad]
            ([nombre_actividad], [descripcion_actividad], [fecha_inicio_actividad],
             [fecha_fin_actividad], [cupo_maximo_actividad], [Comunidad_idComunidad],
             [catalogoEstadoActividad_idcatalogo], [Direccion_idDireccion])
        VALUES
            (N'Prevencion de consumo', N'Charlas y dinamicas sobre factores protectores y autocuidado',
             '2026-12-05T09:00:00', '2026-12-05T13:00:00', 40,
             @Comunidad5, @ActividadPlanificada, @DirComunidad5);
        SET @Actividad5 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Actividad]
            ([nombre_actividad], [descripcion_actividad], [fecha_inicio_actividad],
             [fecha_fin_actividad], [cupo_maximo_actividad], [Comunidad_idComunidad],
             [catalogoEstadoActividad_idcatalogo], [Direccion_idDireccion])
        VALUES
            (N'Encuentro no supervisado', N'Propuesta rechazada por horario nocturno y falta de supervision adulta',
             '2026-12-12T22:00:00', '2026-12-13T02:00:00', 15,
             @Comunidad4, @ActividadNoApta, @DirComunidad4);
        SET @Actividad6 = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 10. Participaciones: historial personal de actividades
        ---------------------------------------------------------------------------
        INSERT INTO [dbo].[Participacion]
            ([fecha_inscripcion], [asistio], [Usuario_idUsuario], [Actividad_idActividad])
        VALUES
            ('2026-09-01T10:00:00', 1, @Ana, @Actividad1),
            ('2026-10-25T10:00:00', 1, @Ana, @Actividad2),
            ('2026-09-02T11:00:00', 1, @Luis, @Actividad1),
            ('2026-11-10T09:00:00', 0, @Luis, @Actividad3),
            ('2026-10-20T14:00:00', 1, @Camila, @Actividad2),
            ('2026-09-25T12:00:00', 1, @Camila, @Actividad4),
            ('2026-09-26T12:00:00', 0, @Diego, @Actividad4),
            ('2026-11-15T08:00:00', 0, @Sofia, @Actividad3),
            ('2026-11-16T08:00:00', 0, @Sofia, @Actividad5),
            ('2026-08-20T08:00:00', 0, @Andres, @Actividad1);

        ---------------------------------------------------------------------------
        -- 11. Alertas tempranas para distintos patrones de riesgo
        ---------------------------------------------------------------------------
        DECLARE @Alerta1 INT;
        DECLARE @Alerta2 INT;
        DECLARE @Alerta3 INT;
        DECLARE @Alerta4 INT;

        INSERT INTO [dbo].[Alerta]
            ([asunto_alerta], [descripcion_alerta], [fecha_alerta],
             [estudiante_idUsuario], [encargadoCreacionAlerta_idUsuario1],
             [catalogoTipoAlerta_idcatalogo], [catalogoEstadoAlerta_idcatalogo])
        VALUES
            (N'Ausencias consecutivas', N'Tres ausencias escolares y una actividad comunitaria perdida',
             '2026-11-17T08:00:00', @Luis, @Marta, @AlertaAusentismo, @AlertaNueva);
        SET @Alerta1 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Alerta]
            ([asunto_alerta], [descripcion_alerta], [fecha_alerta],
             [estudiante_idUsuario], [encargadoCreacionAlerta_idUsuario1],
             [catalogoTipoAlerta_idcatalogo], [catalogoEstadoAlerta_idcatalogo])
        VALUES
            (N'Conflictos reiterados', N'Dos incidentes de confrontacion durante actividades comunitarias',
             '2026-10-22T13:30:00', @Diego, @Carlos, @AlertaViolencia, @AlertaEnSeguimiento);
        SET @Alerta2 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Alerta]
            ([asunto_alerta], [descripcion_alerta], [fecha_alerta],
             [estudiante_idUsuario], [encargadoCreacionAlerta_idUsuario1],
             [catalogoTipoAlerta_idcatalogo], [catalogoEstadoAlerta_idcatalogo])
        VALUES
            (N'Indicadores de consumo', N'Cambios conductuales y ausencias reportados por familia y centro educativo',
             '2026-11-12T10:15:00', @Ana, @Marta, @AlertaConsumo, @AlertaEnSeguimiento);
        SET @Alerta3 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[Alerta]
            ([asunto_alerta], [descripcion_alerta], [fecha_alerta],
             [estudiante_idUsuario], [encargadoCreacionAlerta_idUsuario1],
             [catalogoTipoAlerta_idcatalogo], [catalogoEstadoAlerta_idcatalogo])
        VALUES
            (N'Riesgo de desercion', N'Bajo rendimiento y dos actividades de apoyo sin asistencia',
             '2026-11-18T09:20:00', @Sofia, @Elena, @AlertaDesercion, @AlertaNueva);
        SET @Alerta4 = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 12. Seguimiento individual
        ---------------------------------------------------------------------------
        INSERT INTO [dbo].[Seguimiento]
            ([asunto_seguimiento], [descripcion_seguimiento], [fecha_seguimiento],
             [encargadoSeguimiento_idUsuario], [estudianteSeguimiento_idUsuario])
        VALUES
            (N'Plan de asistencia', N'Se acuerda calendario semanal y contacto con la familia.',
             '2026-11-18T14:00:00', @Marta, @Luis),
            (N'Mediacion inicial', N'Sesion individual para identificar detonantes de los conflictos.',
             '2026-10-23T15:00:00', @Carlos, @Diego),
            (N'Referencia preventiva', N'Se coordina valoracion con orientacion del centro educativo.',
             '2026-11-13T11:00:00', @Marta, @Ana),
            (N'Refuerzo academico', N'Se incorpora al programa de mentoria y se informa a la familia.',
             '2026-11-19T13:00:00', @Elena, @Sofia),
            (N'Revision mensual', N'Se revisan asistencia, participacion comunitaria y progreso escolar.',
             '2026-11-24T10:00:00', @Marta, @Luis);

        ---------------------------------------------------------------------------
        -- 13. Centros educativos
        ---------------------------------------------------------------------------
        DECLARE @Centro1 INT;
        DECLARE @Centro2 INT;
        DECLARE @Centro3 INT;

        INSERT INTO [dbo].[CentroEducativo]
            ([nombre_centroEducativo], [fecha_registro_centroEducativo], [activo],
             [Direccion_idDireccion])
        VALUES
            (N'Colegio Comunitario San Miguel', '2026-08-01T08:00:00', 1, @DirCentro1);
        SET @Centro1 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[CentroEducativo]
            ([nombre_centroEducativo], [fecha_registro_centroEducativo], [activo],
             [Direccion_idDireccion])
        VALUES
            (N'Liceo de Hatillo', '2026-08-02T08:00:00', 1, @DirCentro2);
        SET @Centro2 = CONVERT(INT, SCOPE_IDENTITY());

        INSERT INTO [dbo].[CentroEducativo]
            ([nombre_centroEducativo], [fecha_registro_centroEducativo], [activo],
             [Direccion_idDireccion])
        VALUES
            (N'Colegio Tecnico de Mercedes', '2026-08-03T08:00:00', 1, @DirCentro3);
        SET @Centro3 = CONVERT(INT, SCOPE_IDENTITY());

        ---------------------------------------------------------------------------
        -- 14. Integracion de estudiantes con centros educativos
        ---------------------------------------------------------------------------
        INSERT INTO [dbo].[UsuarioCentroEducativo]
            ([estudianteActivo], [Usuario_idUsuario], [CentroEducativo_idCentroEducativo])
        VALUES
            (1, @Ana, @Centro1),
            (1, @Luis, @Centro1),
            (1, @Camila, @Centro2),
            (1, @Diego, @Centro2),
            (1, @Sofia, @Centro3),
            (0, @Andres, @Centro1);

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        THROW;
    END CATCH;
END
ELSE
    PRINT N'Se omitieron los datos de demostración: ya existen registros.';
GO

-- 3. Cuentas de acceso y relaciones institucionales.
-- Migracion aditiva: ejecutar despues de la BD y los datos de prueba existentes.
USE [PrevencionJuvenil];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.CuentaAcceso', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CuentaAcceso (
        IdCuenta INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_CuentaAcceso PRIMARY KEY,
        Nombre NVARCHAR(120) NOT NULL,
        Correo NVARCHAR(254) NOT NULL CONSTRAINT UQ_CuentaAcceso_Correo UNIQUE,
        PasswordHash NVARCHAR(512) NOT NULL,
        Rol NVARCHAR(30) NOT NULL,
        IdComunidad INT NULL CONSTRAINT FK_CuentaAcceso_Comunidad REFERENCES dbo.Comunidad(idComunidad),
        IdCentroEducativo INT NULL CONSTRAINT FK_CuentaAcceso_Centro REFERENCES dbo.CentroEducativo(idCentroEducativo),
        IdEncargado INT NULL CONSTRAINT FK_CuentaAcceso_Encargado REFERENCES dbo.Usuario(idUsuario),
        Activo BIT NOT NULL CONSTRAINT DF_CuentaAcceso_Activo DEFAULT (1),
        VersionSesion INT NOT NULL CONSTRAINT DF_CuentaAcceso_Version DEFAULT (1),
        CONSTRAINT CK_CuentaAcceso_Rol CHECK (
          (Rol = N'Comunidad' AND IdComunidad IS NOT NULL AND IdCentroEducativo IS NULL) OR
          (Rol = N'Centro educativo' AND IdComunidad IS NULL AND IdCentroEducativo IS NOT NULL) OR
          (Rol IN (N'Administrador', N'Autoridad') AND IdComunidad IS NULL AND IdCentroEducativo IS NULL AND IdEncargado IS NULL)
        )
    );
END;
COMMIT TRANSACTION;
GO
SELECT COUNT(*) AS CuentasRegistradas FROM dbo.CuentaAcceso;
GO

-- 4. Organización de actividades y asignación de alertas.
USE [PrevencionJuvenil];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.Actividad','IdCentroOrganizador') IS NULL
    ALTER TABLE dbo.Actividad ADD IdCentroOrganizador INT NULL REFERENCES dbo.CentroEducativo(idCentroEducativo);
IF COL_LENGTH('dbo.Alerta','IdCuentaAutoridad') IS NULL
    ALTER TABLE dbo.Alerta ADD IdCuentaAutoridad INT NULL REFERENCES dbo.CuentaAcceso(IdCuenta);
COMMIT;
GO
SELECT COL_LENGTH('dbo.Actividad','IdCentroOrganizador') AS Actividad, COL_LENGTH('dbo.Alerta','IdCuentaAutoridad') AS Alerta;
GO

-- 5. Motor de alertas automáticas.
USE [PrevencionJuvenil];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.AlertaActividadAutomatica', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AlertaActividadAutomatica (
        IdAlertaAutomatica INT IDENTITY(1,1) PRIMARY KEY,
        IdActividad INT NOT NULL REFERENCES dbo.Actividad(idActividad),
        Regla NVARCHAR(40) NOT NULL,
        Descripcion NVARCHAR(240) NOT NULL,
        DetectadaUtc DATETIME2 NOT NULL,
        ActualizadaUtc DATETIME2 NOT NULL,
        Activa BIT NOT NULL,
        CONSTRAINT UQ_AlertaActividad_Regla UNIQUE(IdActividad, Regla)
    );
END;
COMMIT;
GO
CREATE OR ALTER PROCEDURE dbo.RevisarAlertasActividades
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRANSACTION;
    DECLARE @lock INT;
    EXEC @lock = sys.sp_getapplock @Resource=N'WorldSolutions.AlertasActividades', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=5000;
    IF @lock < 0 THROW 50001, 'No se pudo iniciar la revision automatica.', 1;
    DECLARE @ahora DATETIME2 = SYSUTCDATETIME();
    -- Las fechas del proyecto se interpretan en hora local de Costa Rica (UTC-6).
    DECLARE @local DATETIME2 = DATEADD(hour,-6,@ahora);
    DECLARE @hallazgos TABLE(IdActividad INT, Regla NVARCHAR(40), Descripcion NVARCHAR(240), PRIMARY KEY(IdActividad,Regla));
    INSERT INTO @hallazgos
    SELECT a.idActividad, N'NO_APTA', N'Actividad marcada como no apta. Revisar la propuesta antes de autorizarla.'
    FROM dbo.Actividad a JOIN dbo.catalogo c ON c.idcatalogo=a.catalogoEstadoActividad_idcatalogo
    JOIN dbo.tipoCatalogo t ON t.idtipoCatalogo=c.tipoCatalogo_idtipoCatalogo
    WHERE t.nombre_catalogo=N'Estado de actividad' AND c.descripcion_catalogo=N'No apta';
    INSERT INTO @hallazgos
    SELECT a.idActividad, N'CUPO_EXCEDIDO', CONCAT(N'Inscripciones: ', COUNT_BIG(*), N'. Cupo autorizado: ', a.cupo_maximo_actividad, N'. Revisar capacidad.')
    FROM dbo.Actividad a JOIN dbo.Participacion p ON p.Actividad_idActividad=a.idActividad
    GROUP BY a.idActividad,a.cupo_maximo_actividad HAVING COUNT_BIG(*)>a.cupo_maximo_actividad;
    INSERT INTO @hallazgos
    SELECT a.idActividad, N'ESTADO_PENDIENTE', N'La fecha de fin ya pasó y la actividad sigue planificada o en curso. Verificar el estado.'
    FROM dbo.Actividad a JOIN dbo.catalogo c ON c.idcatalogo=a.catalogoEstadoActividad_idcatalogo
    JOIN dbo.tipoCatalogo t ON t.idtipoCatalogo=c.tipoCatalogo_idtipoCatalogo
    WHERE t.nombre_catalogo=N'Estado de actividad' AND c.descripcion_catalogo IN(N'Planificada',N'En curso') AND a.fecha_fin_actividad<@local;
    UPDATE x SET Activa=1, Descripcion=h.Descripcion, ActualizadaUtc=@ahora,
        DetectadaUtc=CASE WHEN x.Activa=0 THEN @ahora ELSE x.DetectadaUtc END
    FROM dbo.AlertaActividadAutomatica x JOIN @hallazgos h ON h.IdActividad=x.IdActividad AND h.Regla=x.Regla
    WHERE x.Activa=0 OR x.Descripcion<>h.Descripcion;
    INSERT INTO dbo.AlertaActividadAutomatica(IdActividad,Regla,Descripcion,DetectadaUtc,ActualizadaUtc,Activa)
    SELECT h.IdActividad,h.Regla,h.Descripcion,@ahora,@ahora,1 FROM @hallazgos h
    WHERE NOT EXISTS(SELECT 1 FROM dbo.AlertaActividadAutomatica x WHERE x.IdActividad=h.IdActividad AND x.Regla=h.Regla);
    UPDATE x SET Activa=0,ActualizadaUtc=@ahora FROM dbo.AlertaActividadAutomatica x
    WHERE x.Activa=1 AND NOT EXISTS(SELECT 1 FROM @hallazgos h WHERE h.IdActividad=x.IdActividad AND h.Regla=x.Regla);
    COMMIT;
END;
GO
EXEC dbo.RevisarAlertasActividades;
GO
SELECT IdAlertaAutomatica, IdActividad, Regla, Descripcion, Activa FROM dbo.AlertaActividadAutomatica;
GO

-- 6. Verificación final sin exponer contraseñas ni datos personales.
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = N'dbo' AND TABLE_TYPE = N'BASE TABLE' ORDER BY TABLE_NAME;
SELECT COUNT(*) AS CuentasRegistradas FROM dbo.CuentaAcceso;
GO
