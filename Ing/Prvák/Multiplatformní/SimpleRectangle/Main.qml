import QtQuick

Window{
    title: "Hello world"
    width: 800
    height: 600
    visible: true

    Timer{
        id: mainTimer
        interval: 1000
        running: true
        repeat: true
        onTriggered: {
            mainRect.x = Math.random() * (mainRect.parent.width - mainRect.width)
            mainRect.y = Math.random() * (mainRect.parent.height - mainRect.height)
        }
    }
    Text{
        anchors.bottom: playGround.top
        anchors.left: playGround.left
        anchors.margins: 2
        text: qsTr("Click count: " + playGround.clickCount)

    }

    Text{
        anchors.bottom: playGround.top
        anchors.right: playGround.right
        anchors.margins: 2
        text: qsTr("Timer interval: " + mainTimer.interval + "ms")
    }

    Rectangle{
        id: playGround

        property int clickCount: 0

        anchors.fill: parent
        anchors.margins: 10
        anchors.topMargin: 20
        color: "lightgray"
        border.color: "black"
        border.width: 1
        radius: 10
        Rectangle{
            id: mainRect
            width: (parent.width > 800)?100: parent.width/8;
            height: (parent.height > 600)?100: parent.height/8;
            x: 100
            y: 100
            radius: 20
            color: "lightblue"
            border.color: "black"
            border.width: 2

            MouseArea{
                anchors.fill: parent
                onClicked:{
                    playGround.clickCount -= 1
                    mainTimer.interval += 50
                }
            }

            Behavior on x{
                NumberAnimation{
                    duration: mainTimer.interval
                    easing.type: "OutElastic"
                }
            }
            Behavior on y{
                NumberAnimation{
                    duration: mainTimer.interval
                    easing.type: "OutElastic"
                }
            }

            Text{
                text: "Click me!"
                anchors.centerIn: parent
            }
            MouseArea{
                anchors.fill: parent
                onClicked: {
                    mainRect.x = Math.random() * (mainRect.parent.width - mainRect.width)
                    mainRect.y = Math.random() * (mainRect.parent.height - mainRect.height)
                    playGround.clickCount += 1
                    mainTimer.interval -= 50
                }

            }

        }
    }
}