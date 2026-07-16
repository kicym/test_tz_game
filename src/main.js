
// прототип геймплея

options.__soundDisabled = 0;

// Отладка
var originalLoadLevel = loadLevel;
loadLevel = function(levelNumber) {
    consoleLog('🔄 ЗАГРУЗКА УРОВНЯ ' + levelNumber);
    consoleLog('📊 Текущий big_blocks: ' + big_blocks);
    originalLoadLevel(levelNumber);
};

var originalShowWin = show_win;
show_win = function() {
    consoleLog('🎉 ВЫЗВАНА show_win() для уровня ' + currentLevel);
    originalShowWin();
};

var level
    , rubber
    , blocks = []
    , big_blocks = 0;

var currentLevel = 1;
var totalLevels = 3;

var levelData = {
    1: { name: 'level_1', hp: 100 },
    2: { name: 'level_2', hp: 150 },
    3: { name: 'level_3', hp: 200 }
};

function loadLevel(levelNumber) {
    if (!levelData[levelNumber]) {
        consoleLog('❌ Уровень ' + levelNumber + ' не найден!');
        return;
    }

    currentLevel = levelNumber;
    consoleLog('🎮 Загрузка уровня ' + levelNumber);

    // Удаляем старый уровень
    if (level && !level.__destructed) {
        level.__removeFromParent();
    }

    // Сбрасываем переменные
    blocks = [];
    big_blocks = 0;

    // Инициализируем новый уровень
    initLevel(levelNumber);
}

function nextLevel() {

    if (windowManager && windowManager.__closeAllWindows) {
        windowManager.__closeAllWindows();
    }
    if (currentLevel < totalLevels) {
        loadLevel(currentLevel + 1);
    } else {
        showGameComplete();
    }
}

function restartLevel() {
    loadLevel(currentLevel);
}

function showGameComplete() {
    playSound('win');

    showWindow('game_complete', wnd => {
        wnd.__setAliasesData({
            title: {
                __text: '🏆 Поздравляем!'
            },
            subtitle: {
                __text: 'Вы прошли все уровни!'
            },
            button: {
                __text: '🔄 Начать заново',
                __onTap() {
                    loadLevel(1);
                },
                __onTapHighlight: 1
            }
        });
    });
}

function looperPostOne(f, delay) {
    if (f.__posted > 0) {
        f.__posted = _clearTimeout(f.__posted);
    }

    if (!f.__posted) {
        if (delay) {
            f.__posted = _setTimeout(() => {
                f.__posted = 0;
                f();
            }, delay);
        } else {
            f.__posted = -1;
            looperPost(() => {
                f.__posted = 0;
                f();
            });
        };
    }
}



function relImpactSpeed(bodyA, bodyB) {
    var va = bodyA.velocity, vb = bodyB.velocity
        , v = new Vector2(va.x - vb.x, va.y - vb.y);
    return v.__length();
}

function addBreakBlock(x, y, velocity){
    var breack_block = level.__addChildBox({
        __img: 'break_' + randomInt(1, 9),
        __ofs: [x, y, -20],
        __rotate: randomInt(0, 360),
        __physics: {
            __isStatic: false,
            __friction: 10,
            __frictionAir: 1,
            __frictionStatic: 50,
            __restitution: 0,
            __density: 1,
            __bodyType: 1
        }
    });
    looperPost(a => {
        if (breack_block.__ph_body){
            ph_Body.setVelocity(breack_block.__ph_body, new Vector2(velocity.x + randomFloat(-10, 10),velocity.y + randomFloat(-8, 3)));
            _setTimeout(() => {
                if (breack_block.__ph_body) {
                    initCollision(breack_block.__ph_body, breack_block, 50);
                    _setTimeout(() => {
                        if (!breack_block.__destructed) {
                            removeBlock(breack_block);
                        }
                    }, randomFloat(5, 10));
                }
            }, 1);
        }
    });
}

function awakeBlocks(){

    $each(blocks, b => {
        b.__ph_awake();
    });
}

function removeBlock(block){
    removeFromArray(block, blocks);
    var size = block.__size, v = block.__ph_body.velocity;

    block.__removeFromParent();

    looperPostOne(awakeBlocks);


    if (block.__needBreaks) {

        playSound('break_' + randomInt(1, 4), 0, 0, 0.5);

        var step = 50,
            bx = block.__x - size.x/2,
            by = block.__y - size.y/2;

        // todo: не учитывается вращение блока
        for (var x = 0; x < size.x; x += step) {
            for (var y = 0; y < size.y; y += step) {
                addBreakBlock(bx + x, by + y, v);
            }
        }

        big_blocks--;
        consoleLog('🔧 big_blocks' + big_blocks);
        if (big_blocks == 0) {
            _setTimeout(() => {
                consoleLog('🔧 show_win');
                show_win();
            }, 1);
        }
    } else {
        if (random() > 0.5 && !windowManager.__hasOpenedWindow()) {
            playSound('break_' + randomInt(1, 4), 0, 0, 0.5);
        }
    }

}

function initCollision(body, node, hp){
    blocks.push(node);
    body.__hp = hp;
    body.__onCollision = (speed) => {
        var dmg = floor(clamp((speed - 1) * (speed - 2), 0, 100));
        if (dmg && body.__hp) {
            // consoleLog('damage', dmg);
            body.__hp = mmax(0, body.__hp - dmg);
            if (!body.__hp) {
                body.__onCollision = 0;
                looperPost(a => {
                    removeBlock(node);
                });
            }
        }
    }
}


function show_win() {

    playSound('win');

    // Примерный расчет звезд (на основе кол-ва выстрелов)
    var shots = 0; // нужно добавить счетчик выстрелов
    var stars = 1;
    if (shots <= 3) stars = 3;
    else if (shots <= 6) stars = 2;

    var isLastLevel = (currentLevel >= totalLevels);
    consoleLog('🔧 isLastLevel=' + isLastLevel);

    // todo: посчитать очки игрока и выдать звезды
    showWindow('win', wnd => {
        wnd.__setAliasesData({

            levelInfo: {
                __text: '⭐ Уровень ' + currentLevel + ' пройден!'  + '★'.repeat(stars) + '☆'.repeat(3-stars)
            },

            button: {
                __text: isLastLevel ? '🏆 Завершить игру' : '➡️ Следующий уровень',
                __onTap(){
                    consoleLog('🔘 КНОПКА НАЖАТА! currentLevel=' + currentLevel + ', totalLevels=' + totalLevels);
                    // todo: стартовать другой уровень?
                    // consoleLog("not implemented")
                    if (isLastLevel) {
                        showGameComplete();
                    } else {
                        nextLevel();
                    }
                },
                __onTapHighlight: 1
            },
            restartButton: {
                __text: '🔄 Повторить',
                __onTap() {
                    restartLevel();
                },
                __onTapHighlight: 0
            }

        })
    })

}

function initLevel(levelNumber){
    consoleLog('🔧 initLevel(' + levelNumber + ')');

    levelNumber = levelNumber || currentLevel;
    var data = levelData[levelNumber];
    if (!data) {
        consoleLog('❌ Нет данных для уровня ' + levelNumber);
        return;
    }

    var levelName = data.name;
    var blockHp = data.hp || 100;

    consoleLog('📦 Загрузка: ' + levelName + ' (HP: ' + blockHp + ')');
    var newLevel = scene.__addChildBox(levelName);

    if (!newLevel || newLevel.__destructed) {
        consoleLog('❌ ОШИБКА: Не удалось загрузить уровень "' + levelName + '"!');
        consoleLog('📋 Проверьте, что файл ' + levelName + '.json есть в папке layouts/ и добавлен в project.json');
        return;
    }
    // добавляем первый уровень на сцену
    level = newLevel.__setAliasesData({
        rubber(node) {
            rubber = node;
        },

        userInputArea: {
            __dragDist: 1,
            __drag(x, y, dx, dy) {
                // натягиваем резинку
                var dmouse = this.__dmouse = this.__worldPosition.__clone().sub(new Vector2(x, y));
                rubber.__parent.__rotate = -dmouse.__angle() * RAD2DEG;
                rubber.__width = dmouse.__length();
            },
            __dragStart() {
                rubber.__killAllAnimations();
            },
            __dragEnd() {

                playSound('punch');

                // отпускаем резинку
                rubber.__anim({
                    __width: 10
                }, 0.4, 0, easeElasticO);
                var wp = this.__worldPosition
                    , bullet = level.__addChildBox({
                    __effect: 'tail',
                    __img: 'circle1',
                    __size: [28, 28],
                    __ofs: [wp.x, wp.y, -20],
                    __physics: {
                        __isStatic: false,
                        __friction: 130,
                        __frictionAir: 0.2,
                        __frictionStatic: 500,
                        __restitution: 10,
                        __density: 4,
                        __bodyType: 1
                    }
                }).update()
                    , velocity = this.__dmouse.__multiplyScalar(0.2);

                if (bullet.__ph_body) {
                    ph_Body.setVelocity(bullet.__ph_body, velocity);
                }

                // пуля исчезает через 2 сек
                _setTimeout(() => {
                    bullet.__removeFromParent();
                }, 2);

            }
        }
    });


    _setTimeout(a => {
        level.update(1);

        // настраиваем коллизии для отработки повреждения блоков
        ph_Events.on(ph_Engine, 'collisionStart', (event) => {
            var pairs = event.pairs, i, pair, bodyA, bodyB, speed;
            for (i = 0; i < pairs.length; i++) {
                pair = pairs[i];
                bodyA = pair.bodyA;
                bodyB = pair.bodyB;
                speed = relImpactSpeed(bodyA, bodyB);

                if (bodyA && bodyA.__onCollision) bodyA.__onCollision(speed);
                if (bodyB && bodyB.__onCollision) bodyB.__onCollision(speed);
            }
        });

        // проходим по уровню и инициализируем блоки
        level.__traverse(node => {
            var body = node.__ph_body;
            if (body) { // this is block
                var isStatic = body.__isStatic !== undefined ? body.__isStatic : body.isStatic;
                if (isStatic === false) {
                    consoleLog('🧱 Найден блок: ' + (node.__name || 'безымянный'));
                    node.__needBreaks = 1;
                    big_blocks++;
                    initCollision(body, node, blockHp);
                }
            }
        });

        consoleLog('📊 Блоков на уровне: ' + big_blocks);

    }, 0.01);
}


BUS.__addEventListener(
    __ON_GAME_LOADED, a => {
        loadLevel(1);
        return 1;
    }
);
