//
//  DataIngestionView.swift
//  POP.ESM
//
//  Questionnaire within grid world
//

import SwiftUI

struct DataIngestionView: View {
    @EnvironmentObject var appState: AppState
    @State private var currentQuestionIndex = 0
    @State private var questionnaireInput = EventIntelligenceEngine.QuestionnaireInput(
        eventType: .other,
        expectedAttendance: 100,
        hasAlcohol: false,
        hasStage: false,
        hasVendors: false,
        duration: 3600,
        schedule: EventSchedule(startDate: Date(), endDate: Date().addingTimeInterval(3600), timeSlots: [])
    )
    
    var body: some View {
        ZStack {
            // Grid background (will be SceneKit later)
            Color.black
                .ignoresSafeArea()
            
            // Question overlay
            VStack {
                Spacer()
                
                QuestionCard(
                    question: questions[currentQuestionIndex],
                    input: $questionnaireInput,
                    onNext: {
                        handleNext()
                    },
                    onComplete: {
                        handleComplete()
                    }
                )
                .padding()
            }
        }
        .transition(.opacity)
    }
    
    private var questions: [Question] {
        [
            Question(
                id: "eventType",
                text: "What type of event?",
                type: .selection,
                options: EventType.allCases.map { $0.rawValue.capitalized }
            ),
            Question(
                id: "attendance",
                text: "Expected attendance?",
                type: .number,
                options: nil
            ),
            Question(
                id: "alcohol",
                text: "Will you serve alcohol?",
                type: .boolean,
                options: nil
            ),
            Question(
                id: "stage",
                text: "Will there be a stage?",
                type: .boolean,
                options: nil
            ),
            Question(
                id: "vendors",
                text: "Will there be vendors?",
                type: .boolean,
                options: nil
            )
        ]
    }
    
    private func handleNext() {
        if currentQuestionIndex < questions.count - 1 {
            withAnimation {
                currentQuestionIndex += 1
            }
        }
    }
    
    private func handleComplete() {
        // Process questionnaire
        let config = appState.eventIntelligenceEngine.processQuestionnaire(questionnaireInput)
        let event = appState.eventIntelligenceEngine.generateEventFromConfiguration(
            config,
            name: "New Event",
            input: questionnaireInput
        )
        
        appState.domainEngine.createEvent(event)
        appState.currentEvent = event
        
        // Transition to build phase
        withAnimation {
            appState.currentPhase = .build
        }
    }
}

struct Question {
    let id: String
    let text: String
    let type: QuestionType
    let options: [String]?
}

enum QuestionType {
    case selection
    case number
    case boolean
    case text
}

struct QuestionCard: View {
    let question: Question
    @Binding var input: EventIntelligenceEngine.QuestionnaireInput
    let onNext: () -> Void
    let onComplete: () -> Void
    
    @State private var selectedValue: String = ""
    @State private var numberValue: Int = 100
    @State private var boolValue: Bool = false
    
    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text(question.text)
                .font(.title2)
                .foregroundColor(.white)
            
            switch question.type {
            case .selection:
                ForEach(question.options ?? [], id: \.self) { option in
                    Button(action: {
                        selectedValue = option
                        updateInput()
                    }) {
                        Text(option)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(selectedValue == option ? Color.blue : Color.gray.opacity(0.3))
                            .foregroundColor(.white)
                            .cornerRadius(8)
                    }
                }
            case .number:
                Stepper("\(numberValue) people", value: $numberValue, in: 10...10000, step: 10)
                    .foregroundColor(.white)
                    .onChange(of: numberValue) { _ in
                        input.expectedAttendance = numberValue
                    }
            case .boolean:
                Toggle(boolValue ? "Yes" : "No", isOn: $boolValue)
                    .foregroundColor(.white)
                    .onChange(of: boolValue) { _ in
                        updateInput()
                    }
            default:
                EmptyView()
            }
            
            Button(action: {
                if question.id == "vendors" {
                    onComplete()
                } else {
                    onNext()
                }
            }) {
                Text(question.id == "vendors" ? "Create Event" : "Next")
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(Color.blue)
                    .foregroundColor(.white)
                    .cornerRadius(8)
            }
        }
        .padding()
        .background(Color.black.opacity(0.8))
        .cornerRadius(16)
        .onAppear {
            loadCurrentValue()
        }
    }
    
    private func loadCurrentValue() {
        switch question.id {
        case "eventType":
            selectedValue = input.eventType.rawValue.capitalized
        case "attendance":
            numberValue = input.expectedAttendance
        case "alcohol":
            boolValue = input.hasAlcohol
        case "stage":
            boolValue = input.hasStage
        case "vendors":
            boolValue = input.hasVendors
        default:
            break
        }
    }
    
    private func updateInput() {
        switch question.id {
        case "eventType":
            if let type = EventType.allCases.first(where: { $0.rawValue.capitalized == selectedValue }) {
                input.eventType = type
            }
        case "alcohol":
            input.hasAlcohol = boolValue
        case "stage":
            input.hasStage = boolValue
        case "vendors":
            input.hasVendors = boolValue
        default:
            break
        }
    }
}

